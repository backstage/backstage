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

import { buildEntitySearch } from './buildEntitySearch';
import {
  buildEntityDocument,
  KEYS_KEY,
  NO_VALUE,
  SEARCH_DOCUMENT_VERSION,
} from './buildEntityDocument';

describe('buildEntityDocument', () => {
  it('maps every search key to its sorted values and lists the keys', () => {
    const rows = buildEntitySearch('e1', {
      apiVersion: 'a/v1',
      kind: 'Component',
      metadata: { name: 'My-Service', tags: ['b', 'a', 'a'] },
      spec: { type: 'Service', owner: 'team-a' },
      relations: [
        { type: 'ownedBy', targetRef: 'group:default/team-a' },
        { type: 'ownedBy', targetRef: 'group:default/team-b' },
      ],
    });
    const result = buildEntityDocument('e1', 'h', rows);

    expect(result.entity_id).toBe('e1');
    expect(result.doc_version).toBe(SEARCH_DOCUMENT_VERSION);
    expect(result.hash).toBe('h');
    expect(result.doc.kind).toEqual(['component']);
    expect(result.doc['metadata.tags']).toEqual(['a', 'b']);
    expect(result.doc['relations.ownedby']).toEqual([
      'group:default/team-a',
      'group:default/team-b',
    ]);
    expect(result.doc[KEYS_KEY]).toEqual(
      [...new Set(rows.map(r => r.key))].sort(),
    );
    expect(result).toMatchObject({
      kind: 'component',
      spec_type: 'service',
      namespace: 'default',
      name: 'my-service',
    });
  });

  it('replaces lone surrogates before grouping keys and values', () => {
    const rows = buildEntitySearch('e1', {
      apiVersion: 'a/v1',
      kind: 'Component',
      metadata: { name: 'n' },
      spec: {
        'key\ud800🚀': 'b',
        'key\udc00🚀': 'a',
        type: ['x\ud800🚀', 'x\udc00🚀'],
      },
    });
    const result = buildEntityDocument('e1', 'h', rows);

    expect(result.doc['spec.key\ufffd🚀']).toEqual(['a', 'b']);
    expect(
      result.doc[KEYS_KEY].filter(key => key.startsWith('spec.key')),
    ).toEqual(['spec.key\ufffd🚀']);
    expect(result.doc['spec.type']).toEqual(['x\ufffd🚀']);
    expect(result.spec_type).toBe('x\ufffd🚀');
  });

  it('keeps keys whose values are all null, with an empty array', () => {
    const rows = buildEntitySearch('e1', {
      apiVersion: 'a/v1',
      kind: 'Component',
      metadata: { name: 'n', description: null as any },
      spec: { type: 'x'.repeat(201) },
    });
    const result = buildEntityDocument('e1', 'h', rows);

    expect(result.doc['metadata.description']).toEqual([]);
    expect(result.doc['spec.type']).toEqual([]);
    expect(result.doc[KEYS_KEY]).toContain('metadata.description');
    expect(result.doc[KEYS_KEY]).toContain('spec.type');
    // too long to index
    expect(result.spec_type).toBe(NO_VALUE);
  });

  it('stores NO_VALUE in a column when the key is missing or has several values', () => {
    const missing = buildEntityDocument(
      'e1',
      'h',
      buildEntitySearch('e1', {
        apiVersion: 'a/v1',
        kind: 'Group',
        metadata: { name: 'g' },
        spec: {},
      }),
    );
    expect(missing.spec_type).toBe(NO_VALUE);
    expect(missing.doc['spec.type']).toBeUndefined();

    const several = buildEntityDocument(
      'e1',
      'h',
      buildEntitySearch('e1', {
        apiVersion: 'a/v1',
        kind: 'Custom',
        metadata: { name: 'c' },
        spec: { type: ['a', 'b'] },
      }),
    );
    expect(several.spec_type).toBe(NO_VALUE);
    expect(several.doc['spec.type']).toEqual(['a', 'b']);
  });

  it('never uses NO_VALUE as a document value', () => {
    const result = buildEntityDocument(
      'e1',
      'h',
      buildEntitySearch('e1', {
        apiVersion: 'a/v1',
        kind: 'Component',
        metadata: { name: NO_VALUE },
        spec: { type: NO_VALUE },
      }),
    );
    expect(result.doc['metadata.name']).toEqual([]);
    expect(result.name).toBe(NO_VALUE);
    expect(result.spec_type).toBe(NO_VALUE);
  });

  it('keeps a key named __proto__', () => {
    const result = buildEntityDocument('e1', 'h', [
      { entity_id: 'e1', key: '__proto__', original_value: 'X', value: 'x' },
    ]);
    expect(Object.entries(result.doc)).toEqual([
      ['__proto__', ['x']],
      [KEYS_KEY, ['__proto__']],
    ]);
    expect(JSON.stringify(result.doc)).toContain('"__proto__":["x"]');
  });
});
