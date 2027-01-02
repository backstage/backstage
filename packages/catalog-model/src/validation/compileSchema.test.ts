/*
 * Copyright 2026 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { compileSchema } from './compileSchema';
import { validateAgainstMetaSchema } from './engine/cfworkerSchemaEngine';

describe('compileSchema', () => {
  const schema = {
    type: 'object',
    required: ['kind'],
    properties: {
      kind: { enum: ['Component'] },
      tags: { type: 'array', items: { type: 'string' } },
      metadata: { $ref: 'EntityMeta' },
    },
  };

  it('validates', () => {
    const validate = compileSchema(schema, { disableCache: true });

    expect(validate({ kind: 'Component', metadata: { name: 'a' } })).toBe(
      undefined,
    );
    expect(validate({ kind: 'Api' })).toEqual([
      expect.objectContaining({ instancePath: '/kind', keyword: 'enum' }),
    ]);
    expect(validate({ kind: 'Component', metadata: { name: 7 } })).toEqual([
      expect.objectContaining({
        instancePath: '/metadata/name',
        keyword: 'type',
      }),
    ]);
    // undefined properties are absent, undefined array items are invalid
    expect(validate({ kind: 'Component', tags: undefined })).toBe(undefined);
    expect(validate({ kind: 'Component', tags: ['a', undefined] })).toEqual([
      expect.objectContaining({ instancePath: '/tags/1', keyword: 'type' }),
    ]);
    expect(validate(undefined)).toEqual([
      expect.objectContaining({ instancePath: '', keyword: 'type' }),
    ]);
  });

  it('applies keywords next to $ref', () => {
    const refSchema = {
      type: 'object',
      properties: {
        metadata: { $ref: 'EntityMeta', required: ['namespace'] },
      },
    };
    const validate = compileSchema(refSchema, { disableCache: true });

    expect(validate({ metadata: { name: 'a', namespace: 'b' } })).toBe(
      undefined,
    );
    expect(validate({ metadata: { name: 'a' } })).toEqual([
      expect.objectContaining({
        instancePath: '/metadata',
        keyword: 'required',
      }),
    ]);
    expect(validate({ metadata: { namespace: 'b' } })).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          instancePath: '/metadata',
          keyword: 'required',
        }),
      ]),
    );
    // The schema passed in is not modified
    expect(refSchema.properties.metadata).toEqual({
      $ref: 'EntityMeta',
      required: ['namespace'],
    });
  });

  it('accepts schemas with undefined values, and checks references up front', () => {
    const validate = compileSchema(
      { type: 'string', description: undefined } as object,
      { disableCache: true },
    );
    expect(validate('a')).toBeUndefined();
    expect(validate(1)).toEqual([expect.anything()]);

    expect(() =>
      compileSchema(
        { type: 'object', properties: { a: { $ref: 'Missing' } } },
        { disableCache: true },
      ),
    ).toThrow(/can't resolve reference "Missing"/);
  });

  it('applies keywords next to a $ref in a schema with an $id', () => {
    const validate = compileSchema(
      {
        $id: 'MyKindV1',
        $ref: 'EntityMeta',
        required: ['labels'],
      },
      { disableCache: true },
    );
    expect(validate({ name: 'a', labels: {} })).toBeUndefined();
    expect(validate({ name: 'a' })).toEqual([
      expect.objectContaining({ keyword: 'required' }),
    ]);
  });

  it('reports the failure within then and else schemas first', () => {
    const validate = compileSchema(
      {
        type: 'object',
        if: { properties: { type: { const: 'service' } } },
        then: { required: ['owner'] },
        else: { properties: { owner: { type: 'string' } } },
      },
      { disableCache: true },
    );
    expect(validate({ type: 'service' })).toEqual([
      expect.objectContaining({ keyword: 'required' }),
    ]);
    expect(validate({ type: 'website', owner: 1 })).toEqual([
      expect.objectContaining({ instancePath: '/owner', keyword: 'type' }),
    ]);
  });

  it('keeps direct dependency failures next to dependent schema failures', () => {
    const validate = compileSchema(
      {
        type: 'object',
        dependencies: { a: ['b'], c: { required: ['d'] } },
      },
      { disableCache: true },
    );
    expect(validate({ a: 1, c: 1 })).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ keyword: 'dependencies', instancePath: '' }),
        expect.objectContaining({ keyword: 'required' }),
      ]),
    );
  });

  it('reports property names with a hash at their own path', () => {
    const validate = compileSchema(
      {
        type: 'object',
        properties: {
          'a#b': { type: 'string' },
          'c d': { type: 'object', properties: { 'e#f': { type: 'string' } } },
        },
      },
      { disableCache: true },
    );
    expect(validate({ 'a#b': 1, 'c d': { 'e#f': 2 } })).toEqual([
      expect.objectContaining({ instancePath: '/a#b', keyword: 'type' }),
      expect.objectContaining({ instancePath: '/c d/e#f', keyword: 'type' }),
    ]);
  });

  it('handles edge case values', () => {
    const validate = compileSchema(
      {
        type: 'object',
        additionalProperties: false,
        properties: {
          a: { type: 'array', items: { type: 'null' } },
          b: { type: 'string' },
        },
      },
      { disableCache: true },
    );

    // data is validated the way it would be stored as JSON, so undefined
    // properties are absent and undefined array items are null
    expect(validate({ a: [undefined], b: undefined })).toBe(undefined);
    expect(validate({ a: [undefined, 1], b: 1 })).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ instancePath: '/a/1', keyword: 'type' }),
        expect.objectContaining({ instancePath: '/b', keyword: 'type' }),
      ]),
    );
    // holes in sparse arrays are null too
    expect(validate({ a: new Array(1) })).toBe(undefined);
    // non-finite numbers are null, as they are once stored
    const number = compileSchema(
      { type: 'object', properties: { n: { type: 'number' } } },
      { disableCache: true },
    );
    for (const n of [NaN, Infinity]) {
      expect(number({ n })).toEqual([
        expect.objectContaining({ instancePath: '/n', keyword: 'type' }),
      ]);
      expect(number({ n, x: undefined })).toEqual([
        expect.objectContaining({ instancePath: '/n', keyword: 'type' }),
      ]);
    }
    // undefined required properties are missing, as they are once stored
    expect(
      compileSchema(
        { type: 'object', required: ['x'] },
        { disableCache: true },
      )({ x: undefined }),
    ).toEqual([expect.objectContaining({ keyword: 'required' })]);
    // an own __proto__ key is still seen as an additional property, also when
    // the data is copied
    expect(validate(JSON.parse('{"__proto__":{"x":1}}'))).toEqual([
      expect.objectContaining({ keyword: 'additionalProperties' }),
    ]);
    expect(
      validate({ ...JSON.parse('{"__proto__":{"x":1}}'), b: undefined }),
    ).toEqual([expect.objectContaining({ keyword: 'additionalProperties' })]);

    // circular references are reported rather than overflowing the stack
    const circular: Record<string, unknown> = { b: 'x' };
    circular.self = circular;
    expect(validate(circular)).toEqual([expect.anything()]);
    expect(validate({ a: [null], b: 'x', c: undefined, d: circular })).toEqual(
      expect.arrayContaining([expect.anything()]),
    );
  });

  it('rejects malformed schemas at compile time', () => {
    const compile = (s: object) => compileSchema(s, { disableCache: true });
    // ajv accepted references that aren't strictly valid URIs
    const validate = compile({
      $id: 'https://example.com/å',
      definitions: { 'a b': { type: 'string' } },
      properties: { x: { $ref: '#/definitions/a b' } },
    });
    expect(validate({ x: 'ok' })).toBe(undefined);
    expect(validate({ x: 1 })).toEqual([
      expect.objectContaining({ instancePath: '/x', keyword: 'type' }),
    ]);
    expect(() => compile({ type: 'not-a-type' })).toThrow(
      /Invalid JSON schema/,
    );
    expect(() =>
      compile({ $schema: 'https://json-schema.org/draft/2020-12/schema' }),
    ).toThrow(/unsupported \$schema/);
    expect(() =>
      compile({ $schema: 'https://json-schema.org/draft-07/schema#' }),
    ).toThrow(/unsupported \$schema/);
    expect(() =>
      compile({
        $schema: 'http://json-schema.org/draft-07/schema#',
        dependencies: { a: ['b'] },
      }),
    ).not.toThrow();
  });

  it('resolves empty references to the schema itself', () => {
    const validate = compileSchema(
      {
        type: 'object',
        properties: { name: { type: 'string' }, child: { $ref: '' } },
      },
      { disableCache: true },
    );
    expect(validate({ child: { child: {} } })).toBe(undefined);
    expect(validate({ child: { name: 1 } })).toEqual([
      expect.objectContaining({ instancePath: '/child/name', keyword: 'type' }),
    ]);
  });

  it('ignores keywords from later drafts, like ajv did', () => {
    const validate = compileSchema(
      {
        type: 'object',
        properties: {
          list: { type: 'array', contains: { type: 'string' }, minContains: 2 },
          tuple: {
            type: 'array',
            items: { type: 'string' },
            prefixItems: [{ type: 'number' }],
          },
          unevaluatedProperties: { type: 'string' },
        },
        dependentRequired: { a: ['b'] },
        unevaluatedProperties: false,
      } as object,
      { disableCache: true },
    );
    expect(validate({ list: ['x', 1], tuple: ['a'], a: 1, extra: 1 })).toBe(
      undefined,
    );
    // properties that happen to share a keyword name still apply
    expect(validate({ unevaluatedProperties: 1 })).toEqual([
      expect.objectContaining({
        instancePath: '/unevaluatedProperties',
        keyword: 'type',
      }),
    ]);
  });

  it('resolves references in dependencies named like keywords', () => {
    const dependencySchema = {
      type: 'object',
      definitions: { owner: { required: ['owner'] } },
      dependencies: {
        type: { $ref: '#/definitions/owner' },
        properties: { $ref: '#/definitions/owner' },
        default: ['owner'],
        kind: { required: ['owner'] },
      },
      // references to dependencies still resolve
      properties: { spec: { $ref: '#/dependencies/kind' } },
    };
    const validate = compileSchema(dependencySchema, {
      disableCache: true,
    });
    expect(validate({ type: 'x', properties: 1, owner: 't' })).toBe(undefined);
    expect(validate({ properties: 1 })).toEqual([
      expect.objectContaining({ keyword: 'required' }),
    ]);
    expect(
      validate({ type: 'x', default: 'y' })
        ?.map(e => e.keyword)
        .sort(),
    ).toEqual(['dependencies', 'required']);
    expect(() =>
      compileSchema(
        { dependencies: { type: { $ref: '#/definitions/missing' } } },
        { disableCache: true },
      ),
    ).toThrow();
  });

  it('supports nullable', () => {
    const validate = compileSchema(
      {
        type: 'object',
        properties: {
          a: { type: 'string', nullable: true },
          b: { type: 'string', enum: ['x', null], nullable: true },
          c: { type: 'string', nullable: false },
          d: { type: 'string', enum: ['x'], nullable: true },
        },
      },
      { disableCache: true },
    );
    expect(validate({ a: null, b: null })).toBe(undefined);
    expect(validate({ a: 'x', b: 'x', c: 'x' })).toBe(undefined);
    expect(validate({ a: 1 })).toEqual([
      expect.objectContaining({ instancePath: '/a' }),
    ]);
    expect(validate({ b: 'y' })).toEqual([
      expect.objectContaining({ instancePath: '/b' }),
    ]);
    expect(validate({ c: null })).toEqual([
      expect.objectContaining({ instancePath: '/c' }),
    ]);
    // enum still applies as written
    expect(validate({ d: null })).toEqual([
      expect.objectContaining({ instancePath: '/d' }),
    ]);

    for (const invalid of [
      { type: 'string', nullable: 'true' },
      { nullable: true },
      { type: ['string', 'null'], nullable: false },
    ]) {
      expect(() => compileSchema(invalid, { disableCache: true })).toThrow();
    }
  });

  it('handles false schemas', () => {
    const reject = compileSchema(false as any, { disableCache: true });
    expect(reject({})).toEqual([expect.anything()]);

    const validate = compileSchema(
      { properties: { forbidden: false, name: { type: 'string' } } },
      { disableCache: true },
    );
    expect(validate({ forbidden: 1, name: 2 })).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ instancePath: '/forbidden' }),
        expect.objectContaining({ instancePath: '/name', keyword: 'type' }),
      ]),
    );

    // a forbidden property is still reported next to an additional one
    const strict = compileSchema(
      {
        properties: { forbidden: false, name: { type: 'string' } },
        additionalProperties: false,
      },
      { disableCache: true },
    );
    const errors = strict({ forbidden: 1, name: 'x', extra: 1 });
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ instancePath: '/forbidden' }),
        expect.objectContaining({ keyword: 'additionalProperties' }),
      ]),
    );
    expect(errors?.map(e => e.instancePath)).not.toContain('/extra');
  });

  it('validates schemas against the meta schema', () => {
    expect(validateAgainstMetaSchema(schema)).toBe(undefined);
    expect(validateAgainstMetaSchema({ type: 'what-is-this' })).toEqual(
      expect.objectContaining({ instancePath: '/type' }),
    );
  });
});
