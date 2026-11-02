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

import { actionsRegistryServiceMock } from '@backstage/backend-test-utils/alpha';
import { CatalogModel } from '@backstage/catalog-model/alpha';
import { createGetCatalogModelDescriptionAction } from './createGetCatalogModelDescriptionAction';
import { JsonObject } from '@backstage/types';
import { ModelHolder } from '../model/ModelHolder';

const model: CatalogModel = {
  listKinds: () => [
    {
      description: 'A software component',
      names: { kind: 'Component', singular: 'component', plural: 'components' },
      versions: [
        { apiVersion: 'backstage.io/v1alpha1' },
        { apiVersion: 'backstage.io/v1alpha1', specType: 'service' },
        { apiVersion: 'backstage.io/v1beta1' },
      ],
    },
  ],
  listRelations: () => [
    {
      fromKind: ['Component'],
      toKind: ['Group', 'User'],
      description: 'Ownership relation',
      forward: { type: 'ownedBy', title: 'owned by' },
      reverse: { type: 'ownerOf', title: 'owner of' },
    },
  ],
  getMetadata: () => ({
    annotations: [
      {
        name: 'backstage.io/managed-by-location',
        title: 'Managed By Location',
        description: 'The location that manages this entity.',
      },
    ],
    labels: [
      {
        name: 'backstage.io/orphan',
        title: 'Orphan',
        description: 'Indicates that this entity is an orphan.',
      },
    ],
    tags: [
      {
        name: 'java',
        title: 'Java',
        description: 'Relates to the Java programming language.',
      },
    ],
  }),
  getKind: ({ kind }) =>
    kind === 'Component'
      ? {
          description: 'A software component',
          apiVersions: ['backstage.io/v1alpha1', 'backstage.io/v1beta1'],
          names: {
            kind: 'Component',
            singular: 'component',
            plural: 'components',
          },
          relationFields: [
            {
              path: 'spec.owner',
              relation: 'ownedBy',
              defaultKind: 'Group',
              defaultNamespace: 'default',
              allowedKinds: ['Group', 'User'],
            },
          ],
          // The flat shape that compiled models produce: composition keywords
          // are not allowed on the root or on its direct properties
          jsonSchema: {
            type: 'object',
            properties: {
              apiVersion: { type: 'string' },
              kind: { type: 'string' },
              metadata: {
                type: 'object',
                properties: { name: { type: 'string' } },
              },
              spec: {
                type: 'object',
                required: ['owner', 'lifecycle'],
                properties: {
                  owner: {
                    type: 'string',
                    description: 'The owner of the component.',
                  },
                  lifecycle: {
                    type: 'string',
                    enum: ['production', 'experimental'],
                  },
                  tags: { type: 'array', items: { type: 'string' } },
                  ids: {
                    type: 'array',
                    items: { type: ['string', 'number'] },
                  },
                  links: { $ref: '#/definitions/Links' },
                  nested: {
                    type: 'object',
                    properties: { deep: { type: 'number' } },
                  },
                },
              },
            },
          },
        }
      : undefined,
  getRelations: () => undefined,
};

type TestVersion = { apiVersion: string; specType?: string };

// Builds a model with a single Widget kind whose spec schema is decided by a
// callback for each version
function createModelWithSpecSchema(
  versions: TestVersion[],
  specSchemaFor: (version: TestVersion) => Record<string, any>,
): CatalogModel {
  const names = { kind: 'Widget', singular: 'widget', plural: 'widgets' };
  return {
    listKinds: () => [{ description: 'The Widget kind', names, versions }],
    listRelations: () => [],
    getMetadata: () => ({ annotations: [], labels: [], tags: [] }),
    getKind: ({ apiVersion, spec }) => ({
      description: 'The Widget kind',
      apiVersions: [apiVersion],
      names,
      relationFields: [],
      jsonSchema: {
        type: 'object',
        required: ['apiVersion', 'kind', 'metadata', 'spec'],
        properties: {
          apiVersion: { const: apiVersion },
          kind: { const: 'Widget' },
          metadata: { type: 'object' },
          spec: specSchemaFor({
            apiVersion,
            specType: typeof spec?.type === 'string' ? spec.type : undefined,
          }),
        },
      },
    }),
    getRelations: () => undefined,
  };
}

// Extracts and parses the fenced json blocks of a description
function jsonBlocks(description: string): any[] {
  return [...description.matchAll(/```json\n([\s\S]*?)\n```/g)].map(m =>
    JSON.parse(m[1]),
  );
}

async function describeModel(testModel?: CatalogModel): Promise<string> {
  const mockActionsRegistry = actionsRegistryServiceMock();
  createGetCatalogModelDescriptionAction({
    modelHolder: testModel
      ? ModelHolder.modelPassthroughForTest(testModel)
      : undefined,
    actionsRegistry: mockActionsRegistry,
  });
  const result = await mockActionsRegistry.invoke({
    id: 'test:get-catalog-model-description',
    input: {},
  });
  return (result as any).output.description as string;
}

describe('createGetCatalogModelDescriptionAction', () => {
  it('should return a markdown description of the catalog model', async () => {
    const description = await describeModel(model);

    expect(description).toContain('# Catalog Model');
    expect(description).toContain('## Entity Kinds');
    expect(description).toContain('## Entity Relations');
    expect(description).toContain('## Entity Metadata field');

    // Kind details
    expect(description).toContain('### Entity Kind "Component"');
    expect(description).toContain('A software component');
    expect(description).toContain('apiVersion: "backstage.io/v1alpha1"');
    expect(description).toContain('spec.type: "service"');
    expect(description).toContain('Singular in text: "component"');
    expect(description).toContain('Plural in text: "components"');

    // Relation details
    expect(description).toContain('### Relation "ownedBy": owned by');
    expect(description).toContain('Ownership relation');
    expect(description).toContain('Reverse type: "ownerOf": owner of');

    // Annotation details
    expect(description).toContain(
      '### Annotation "backstage.io/managed-by-location": Managed By Location',
    );
    expect(description).toContain('The location that manages this entity.');

    // Label details
    expect(description).toContain('### Label "backstage.io/orphan"');
    expect(description).toContain('Indicates that this entity is an orphan.');

    // Tag details
    expect(description).toContain('### Tag "java": Java');
    expect(description).toContain('Relates to the Java programming language.');
  });

  it('should include the JSON schema and relation fields of each kind', async () => {
    const description = await describeModel(model);

    // Every version and spec type has its own schema
    expect(description.match(/#### JSON Schema/g)).toHaveLength(3);
    expect(description).toContain('#### JSON Schema (backstage.io/v1alpha1)');
    expect(description).toContain('#### JSON Schema (backstage.io/v1beta1)');
    expect(description).toContain(
      '#### JSON Schema (backstage.io/v1alpha1; spec.type: "service")',
    );

    // The schemas are compact, without indentation
    expect(description).toMatch(/```json\n\{[^\n]*\}\n```/);

    const [schema] = jsonBlocks(description);
    expect(schema.properties.spec.properties.owner).toEqual({
      type: 'string',
      description: 'The owner of the component.',
    });
    expect(schema.properties.spec.properties.lifecycle.enum).toEqual([
      'production',
      'experimental',
    ]);
    expect(schema.properties.spec.required).toEqual(['owner', 'lifecycle']);

    // The base entity fields are described once, not in every kind schema
    expect(Object.keys(schema.properties)).toEqual(['spec']);
    expect(description).toContain(
      'leave out\nthe "apiVersion", "kind" and "metadata"',
    );

    // Relations are not part of the schema, so they are listed next to it
    expect(description).toContain(
      '* "spec.owner": relation "ownedBy" [default kind: Group; default namespace: default; allowed kinds: Group, User]',
    );
  });

  it('should include the merged schemas of the default model', async () => {
    const description = await describeModel();

    const component = jsonBlocks(
      description.slice(description.indexOf('### Entity Kind "Component"')),
    )[0];
    expect(component.properties.spec.properties.owner).toMatchObject({
      type: 'string',
      description: 'An entity reference to the owner of the component.',
    });
    expect(component.properties.spec.required).toEqual(
      expect.arrayContaining(['owner', 'lifecycle']),
    );
    expect(component.required).toEqual(['spec']);
    expect(component.properties).not.toHaveProperty('metadata');
    expect(component.properties).not.toHaveProperty('apiVersion');
    expect(component.properties).not.toHaveProperty('kind');
    expect(description).toContain(
      `* "spec.owner": relation "ownedBy" [default kind: Group; default namespace: the entity's own; allowed kinds: Group, User]`,
    );
    expect(description).toContain(
      `* "spec.dependencyOf": relation "dependencyOf" [default namespace: the entity's own]`,
    );
  });

  it('should describe every version and spec type separately', async () => {
    const description = await describeModel(
      createModelWithSpecSchema(
        [
          { apiVersion: 'example.com/v1' },
          { apiVersion: 'example.com/v2' },
          { apiVersion: 'example.com/v3' },
          { apiVersion: 'example.com/v1', specType: 'a' },
          { apiVersion: 'example.com/v2', specType: 'a' },
        ],
        ({ apiVersion, specType }) => ({
          type: 'object',
          properties: {
            mode: {
              type: 'string',
              enum:
                apiVersion === 'example.com/v3' ? ['fast', 'slow'] : ['fast'],
            },
            ...(specType ? { [`extra_${specType}`]: { type: 'string' } } : {}),
          },
        }),
      ),
    );

    const schemaOf = (label: string) =>
      jsonBlocks(
        description.slice(description.indexOf(`#### JSON Schema (${label})`)),
      )[0];

    expect(description.match(/#### JSON Schema/g)).toHaveLength(5);
    expect(
      schemaOf('example.com/v1').properties.spec.properties.mode.enum,
    ).toEqual(['fast']);
    expect(
      schemaOf('example.com/v3').properties.spec.properties.mode.enum,
    ).toEqual(['fast', 'slow']);
    expect(
      schemaOf('example.com/v2; spec.type: "a"').properties.spec.properties
        .extra_a,
    ).toEqual({ type: 'string' });
    expect(
      schemaOf('example.com/v2').properties.spec.properties,
    ).not.toHaveProperty('extra_a');
  });

  it('should keep every property of nested schemas without summarizing', async () => {
    const spec = {
      type: 'object',
      properties: {
        deep: {
          type: 'object',
          properties: {
            a: {
              type: 'object',
              properties: {
                b: {
                  type: 'object',
                  properties: { c: { type: 'string', minLength: 1 } },
                },
              },
            },
          },
        },
        choice: { anyOf: [{ type: 'string' }, { type: 'number' }] },
      },
    };
    const description = await describeModel(
      createModelWithSpecSchema([{ apiVersion: 'example.com/v1' }], () => spec),
    );

    expect(jsonBlocks(description)[0].properties.spec).toEqual(spec);
  });

  it('should narrow the described items with a query', async () => {
    const mockActionsRegistry = actionsRegistryServiceMock();

    createGetCatalogModelDescriptionAction({
      modelHolder: ModelHolder.modelPassthroughForTest(model),
      actionsRegistry: mockActionsRegistry,
    });

    const describeWith = async (query: JsonObject) => {
      const result = await mockActionsRegistry.invoke({
        id: 'test:get-catalog-model-description',
        input: { query },
      });
      return (result as any).output.description as string;
    };

    const kind = await describeWith({ type: 'kind', name: 'Component' });
    expect(kind).toContain('### Entity Kind "Component"');
    expect(kind).toContain('## Entity Metadata field');
    expect(kind).not.toContain('## Entity Relations');
    expect(kind).not.toContain('### Annotation');

    const either = await describeWith({
      $any: [
        { type: 'kind', name: 'Component' },
        { type: 'relation', fromKind: { $contains: 'Component' } },
      ],
    });
    expect(either).toContain('### Entity Kind "Component"');
    expect(either).toContain('### Relation "ownedBy"');

    const relation = await describeWith({ type: 'relation', name: 'ownedBy' });
    expect(relation).toContain('### Relation "ownedBy"');
    expect(relation).toContain('## Entity Metadata field');
    expect(relation).not.toContain('## Entity Kinds');

    // Querying by kind returns everything about that kind
    const byKind = await describeWith({ kind: 'Component' });
    expect(byKind).toContain('### Entity Kind "Component"');
    expect(byKind).toContain('Singular in text: "component"');
    expect(byKind).toContain('#### JSON Schema (backstage.io/v1alpha1)');
    expect(byKind).toContain('"lifecycle"');
    expect(byKind).toContain('* "spec.owner": relation "ownedBy"');

    const annotation = await describeWith({
      type: 'annotation',
      name: { $hasPrefix: 'backstage.io/' },
    });
    expect(annotation).toContain(
      '### Annotation "backstage.io/managed-by-location"',
    );
    expect(annotation).not.toContain('## Entity Kinds');
    expect(annotation).not.toContain('### Tag');

    // Field lookups only render the matching fields, without the metadata list
    const field = await describeWith({
      type: 'field',
      kind: 'Component',
      path: 'spec.owner',
    });
    expect(field).toContain('### Entity Kind "Component"');
    expect(field).toContain('#### Relation fields (backstage.io/v1alpha1)');
    expect(field).toContain('#### Relation fields (backstage.io/v1beta1)');
    expect(field).toContain(
      '#### Relation fields (backstage.io/v1alpha1; spec.type: "service")',
    );
    expect(field).toContain('* "spec.owner": relation "ownedBy"');
    expect(field).not.toContain('JSON Schema');
    expect(field).not.toContain('"lifecycle"');
    expect(field).not.toContain('Singular in text');
    expect(field).not.toContain('## Entity Metadata field');

    const relationFields = await describeWith({
      type: 'field',
      relation: 'ownedBy',
    });
    expect(relationFields).toContain('relation "ownedBy"');
    expect(relationFields).not.toContain('JSON Schema');

    const noField = await describeWith({
      type: 'field',
      path: 'spec.nope',
    });
    expect(noField).toContain('No items in the catalog model matched');

    // The metadata list is kept when metadata items match too
    const fieldAndTag = await describeWith({
      $any: [
        { type: 'field', path: 'spec.owner' },
        { type: 'tag', name: 'java' },
      ],
    });
    expect(fieldAndTag).toContain('## Entity Metadata field');
    expect(fieldAndTag).toContain('### Tag "java"');

    const none = await describeWith({ type: 'kind', name: 'Nope' });
    expect(none).toContain('No items in the catalog model matched');
    expect(none).toContain('## Entity Metadata field');
    expect(none).not.toContain('## Entity Kinds');
  });

  it('should include the metadata list unless only fields match', async () => {
    const mockActionsRegistry = actionsRegistryServiceMock();
    const resource = {
      description: 'A resource',
      names: { kind: 'Resource', singular: 'resource', plural: 'resources' },
      versions: [{ apiVersion: 'backstage.io/v1alpha1' }],
    };
    createGetCatalogModelDescriptionAction({
      modelHolder: ModelHolder.modelPassthroughForTest({
        ...model,
        listKinds: () => [...model.listKinds(), resource],
        getKind: input =>
          input.kind === 'Resource'
            ? {
                ...model.getKind({ ...input, kind: 'Component' })!,
                names: resource.names,
                description: resource.description,
              }
            : model.getKind(input),
      }),
      actionsRegistry: mockActionsRegistry,
    });
    const describeWith = async (query: JsonObject) => {
      const result = await mockActionsRegistry.invoke({
        id: 'test:get-catalog-model-description',
        input: { query },
      });
      return (result as any).output.description as string;
    };

    // A kind match keeps the metadata list, even when fields of other kinds
    // match too
    const kindAndField = await describeWith({
      $any: [
        { type: 'kind', name: 'Component' },
        { type: 'field', kind: 'Resource', path: 'spec.owner' },
      ],
    });
    expect(kindAndField).toContain('## Entity Metadata field');
    expect(kindAndField).toContain('Singular in text: "component"');
    expect(kindAndField).toContain('### Entity Kind "Resource"');
    expect(kindAndField).toContain(
      '#### Relation fields (backstage.io/v1alpha1)',
    );
    expect(kindAndField).not.toContain('Singular in text: "resource"');

    const fieldOnly = await describeWith({
      type: 'field',
      kind: 'Resource',
      path: 'spec.owner',
    });
    expect(fieldOnly).not.toContain('## Entity Metadata field');
    expect(fieldOnly).toContain('### Entity Kind "Resource"');
    expect(fieldOnly).not.toContain('### Entity Kind "Component"');
    expect(fieldOnly).toContain('* "spec.owner": relation "ownedBy"');
  });

  it('should be able to query every documented key', async () => {
    const mockActionsRegistry = actionsRegistryServiceMock();
    createGetCatalogModelDescriptionAction({
      modelHolder: ModelHolder.modelPassthroughForTest(model),
      actionsRegistry: mockActionsRegistry,
    });

    const { actions } = await mockActionsRegistry.list();
    const inputSchema = actions[0].schema.input as any;
    const queryDescription = inputSchema.properties.query.description as string;

    // Parses lines like `- kind: { type: "kind", name: kind name, ... }`
    const documented = queryDescription
      .split('\n')
      .map(line => line.match(/^- [^{]+: \{ (.*) \}$/))
      .filter((match): match is RegExpMatchArray => Boolean(match))
      .map(match => {
        const parts = match[1].split(', ');
        const keys = parts.map(part => part.split(':')[0]);
        // The first part documents the type, e.g. `type: "annotation" | "label"`
        const types = [...parts[0].matchAll(/"(\w+)"/g)].map(m => m[1]);
        return { types, keys };
      });
    expect(documented.flatMap(d => d.types).sort()).toEqual([
      'annotation',
      'field',
      'kind',
      'label',
      'relation',
      'tag',
    ]);

    const describeWith = async (query: JsonObject) => {
      const result = await mockActionsRegistry.invoke({
        id: 'test:get-catalog-model-description',
        input: { query },
      });
      return (result as any).output.description as string;
    };
    const noMatch = 'No items in the catalog model matched';

    for (const { types, keys } of documented) {
      for (const type of types) {
        for (const key of keys) {
          await expect(
            describeWith({ type, [key]: { $exists: true } }),
          ).resolves.not.toContain(noMatch);
        }
        await expect(
          describeWith({ type, undocumented: { $exists: true } }),
        ).resolves.toContain(noMatch);
      }
    }
  });
});
