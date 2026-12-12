/*
 * Copyright 2023 The Backstage Authors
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

import {
  coreExtensionData,
  createExtension,
  createExtensionInput,
  createFrontendPlugin,
  Extension,
} from '@backstage/frontend-plugin-api';
import { resolveAppTree } from './resolveAppTree';
// eslint-disable-next-line @backstage/no-relative-monorepo-imports
import { resolveExtensionDefinition } from '../../../frontend-plugin-api/src/wiring/resolveExtensionDefinition';
import { createErrorCollector } from '../wiring/createErrorCollector';
import { ConfigReader } from '@backstage/config';
import { readAppExtensionsConfig } from './readAppExtensionsConfig';

const collector = createErrorCollector();

afterEach(() => {
  const errors = collector.collectErrors();
  if (errors) {
    throw new Error(
      `Unexpected errors: ${errors.map(e => e.message).join(', ')}`,
    );
  }
});

const extension = resolveExtensionDefinition(
  createExtension({
    name: 'test',
    attachTo: { id: 'nonexistent', input: 'nonexistent' },
    output: [],
    factory: () => [],
  }),
) as Extension<unknown, unknown>;

const baseSpec = {
  extension,
  attachTo: { id: 'nonexistent', input: 'nonexistent' },
  disabled: false,
  plugin: createFrontendPlugin({ pluginId: 'app' }),
};

describe('buildAppTree', () => {
  it('orders each input independently after redirects, retaining unlisted and disabled children', () => {
    const parent = resolveExtensionDefinition(
      createExtension({
        name: 'parent',
        attachTo: { id: 'none', input: 'none' },
        inputs: {
          cards: createExtensionInput([], {
            replaces: [{ id: 'old-parent', input: 'cards' }],
          }),
          other: createExtensionInput([]),
        },
        output: [],
        factory: () => [],
      }),
    ) as Extension<unknown>;
    const specs = [
      { ...baseSpec, id: 'parent', extension: parent },
      ...[
        'entity-card:catalog/about',
        'entity-card:catalog/labels',
        'entity-card:catalog/links',
      ].map(id => ({
        ...baseSpec,
        id,
        disabled: id === 'entity-card:catalog/links',
        attachTo: { id: 'old-parent', input: 'cards' },
      })),
      { ...baseSpec, id: 'other', attachTo: { id: 'parent', input: 'other' } },
    ];
    const build = (order: string[]) => {
      const parsed = readAppExtensionsConfig(
        new ConfigReader({
          app: { extensions: { parent: { inputs: { cards: { order } } } } },
        }),
        collector,
      );
      return resolveAppTree(
        'parent',
        specs,
        collector,
        new Map([['parent', parsed.parameters[0].inputs!]]),
      );
    };
    for (const [order, expected] of [
      [
        ['entity-card:catalog/links'],
        [
          'entity-card:catalog/links',
          'entity-card:catalog/about',
          'entity-card:catalog/labels',
        ],
      ],
      [
        ['entity-card:catalog/links', '*', 'entity-card:catalog/about'],
        [
          'entity-card:catalog/links',
          'entity-card:catalog/about',
          'entity-card:catalog/labels',
        ],
      ],
      [
        ['missing', 'other'],
        [
          'entity-card:catalog/about',
          'entity-card:catalog/labels',
          'entity-card:catalog/links',
        ],
      ],
      [
        [],
        [
          'entity-card:catalog/about',
          'entity-card:catalog/labels',
          'entity-card:catalog/links',
        ],
      ],
    ]) {
      const tree = build(order);
      expect(
        tree.root.edges.attachments.get('cards')?.map(n => n.spec.id),
      ).toEqual(expected);
      expect(
        tree.root.edges.attachments.get('other')?.map(n => n.spec.id),
      ).toEqual(['other']);
      expect(tree.nodes.get('entity-card:catalog/links')?.spec.disabled).toBe(
        true,
      );
      expect(tree.root.spec).not.toHaveProperty('inputs');
    }
    const tree = build([
      'entity-card:catalog/links',
      'entity-card:catalog/links',
      'entity-card:catalog/about',
    ]);
    expect(
      tree.root.edges.attachments.get('cards')?.map(n => n.spec.id),
    ).toEqual([
      'entity-card:catalog/links',
      'entity-card:catalog/about',
      'entity-card:catalog/labels',
    ]);
    expect(collector.collectErrors()?.map(e => e.code)).toEqual([
      'EXTENSION_CONFIG_INVALID',
    ]);
    const unknown = resolveAppTree(
      'parent',
      specs,
      collector,
      new Map([
        ['parent', { typo: { order: ['other'] }, empty: {}, toString: {} }],
      ]),
    );
    expect(
      unknown.root.edges.attachments.get('cards')?.map(n => n.spec.id),
    ).toEqual([
      'entity-card:catalog/about',
      'entity-card:catalog/labels',
      'entity-card:catalog/links',
    ]);
    expect(collector.collectErrors()?.map(e => e.code)).toEqual([
      'EXTENSION_CONFIGURATION_INVALID',
      'EXTENSION_CONFIGURATION_INVALID',
      'EXTENSION_CONFIGURATION_INVALID',
    ]);
  });

  it('should fail to create an empty tree', () => {
    expect(() => resolveAppTree('app', [], collector)).toThrow(
      "No root node with id 'app' found in app tree",
    );
  });

  it('should create a tree with only one node', () => {
    const tree = resolveAppTree('app', [{ ...baseSpec, id: 'app' }], collector);
    expect(tree.root).toEqual({
      spec: { ...baseSpec, id: 'app' },
      edges: { attachments: new Map() },
    });
    expect(Array.from(tree.orphans)).toEqual([]);
    expect(Array.from(tree.nodes.keys())).toEqual(['app']);
  });

  it('should create a tree', () => {
    const tree = resolveAppTree(
      'b',
      [
        { ...baseSpec, id: 'a' },
        { ...baseSpec, id: 'b' },
        { ...baseSpec, id: 'c' },
        { ...baseSpec, attachTo: { id: 'b', input: 'x' }, id: 'bx1' },
        { ...baseSpec, attachTo: { id: 'b', input: 'x' }, id: 'bx2' },
        { ...baseSpec, attachTo: { id: 'b', input: 'y' }, id: 'by1' },
        { ...baseSpec, attachTo: { id: 'd', input: 'x' }, id: 'dx1' },
      ],
      collector,
    );

    expect(Array.from(tree.nodes.keys())).toEqual([
      'a',
      'b',
      'c',
      'bx1',
      'bx2',
      'by1',
      'dx1',
    ]);

    expect(JSON.parse(JSON.stringify(tree.root))).toMatchInlineSnapshot(`
      {
        "attachments": {
          "x": [
            {
              "id": "bx1",
            },
            {
              "id": "bx2",
            },
          ],
          "y": [
            {
              "id": "by1",
            },
          ],
        },
        "id": "b",
      }
    `);
    expect(String(tree.root)).toMatchInlineSnapshot(`
      "<b>
        x [
          <bx1 />
          <bx2 />
        ]
        y [
          <by1 />
        ]
      </b>"
    `);

    const orphans = Array.from(tree.orphans).map(String);
    expect(orphans).toMatchInlineSnapshot(`
      [
        "<a />",
        "<c />",
        "<dx1 />",
      ]
    `);
  });

  it('should create a tree with clones', () => {
    const tree = resolveAppTree(
      'a',
      [
        { ...baseSpec, id: 'a' },
        { ...baseSpec, id: 'b', attachTo: { id: 'a', input: 'x' } },
        {
          ...baseSpec,
          id: 'c',
          attachTo: [
            { id: 'a', input: 'x' },
            { id: 'b', input: 'x' },
          ] as any,
        },
        {
          ...baseSpec,
          id: 'd',
          attachTo: [
            { id: 'b', input: 'x' },
            { id: 'c', input: 'x' },
          ] as any,
        },
      ],
      collector,
    );

    expect(Array.from(tree.nodes.keys())).toEqual(['a', 'b', 'c', 'd']);

    expect(String(tree.root)).toMatchInlineSnapshot(`
      "<a>
        x [
          <b>
            x [
              <c>
                x [
                  <d />
                ]
              </c>
              <d />
            ]
          </b>
          <c>
            x [
              <d />
            ]
          </c>
        ]
      </a>"
    `);

    const orphans = Array.from(tree.orphans).map(String);
    expect(orphans).toMatchInlineSnapshot(`[]`);
  });

  it('should create a tree out of order', () => {
    const tree = resolveAppTree(
      'b',
      [
        { ...baseSpec, attachTo: { id: 'b', input: 'x' }, id: 'bx2' },
        { ...baseSpec, id: 'a' },
        { ...baseSpec, attachTo: { id: 'b', input: 'y' }, id: 'by1' },
        { ...baseSpec, id: 'b' },
        { ...baseSpec, attachTo: { id: 'b', input: 'x' }, id: 'bx1' },
        { ...baseSpec, id: 'c' },
        { ...baseSpec, attachTo: { id: 'd', input: 'x' }, id: 'dx1' },
      ],
      collector,
    );

    expect(Array.from(tree.nodes.keys())).toEqual([
      'bx2',
      'a',
      'by1',
      'b',
      'bx1',
      'c',
      'dx1',
    ]);

    expect(String(tree.root)).toMatchInlineSnapshot(`
      "<b>
        x [
          <bx2 />
          <bx1 />
        ]
        y [
          <by1 />
        ]
      </b>"
    `);

    const orphans = Array.from(tree.orphans).map(String);
    expect(orphans).toMatchInlineSnapshot(`
      [
        "<a />",
        "<c />",
        "<dx1 />",
      ]
    `);
  });

  it('ignores duplicate extensions', () => {
    const tree = resolveAppTree(
      'a',
      [
        { ...baseSpec, id: 'a' },
        { ...baseSpec, id: 'a' },
      ],
      collector,
    );
    expect(Array.from(tree.nodes.keys())).toEqual(['a']);
  });

  describe('redirects', () => {
    it('should throw an error when theres a duplicate redirect target', () => {
      const e1 = resolveExtensionDefinition(
        createExtension({
          name: 'test',
          attachTo: { id: 'nonexistent', input: 'nonexistent' },
          inputs: {
            test: createExtensionInput([coreExtensionData.reactElement], {
              replaces: [{ id: 'a', input: 'test' }],
            }),
          },
          output: [],
          factory: () => [],
        }),
      ) as Extension<unknown, unknown>;

      const e2 = resolveExtensionDefinition(
        createExtension({
          name: 'test-2',
          attachTo: { id: 'nonexistent', input: 'nonexistent' },
          inputs: {
            test: createExtensionInput([coreExtensionData.reactElement], {
              replaces: [{ id: 'a', input: 'test' }],
            }),
          },
          output: [],
          factory: () => [],
        }),
      ) as Extension<unknown, unknown>;

      const tree = resolveAppTree(
        'a',
        [
          { ...baseSpec, id: 'a', extension: e1 },
          { ...baseSpec, id: 'b', extension: e2 },
        ],
        collector,
      );

      expect(Array.from(tree.nodes.keys())).toEqual(['a', 'b']);

      expect(collector.collectErrors()).toEqual([
        {
          code: 'EXTENSION_INPUT_REDIRECT_CONFLICT',
          message:
            "Duplicate redirect target for input 'test' in extension 'b'",
          context: {
            node: expect.objectContaining({
              spec: { ...baseSpec, id: 'b', extension: e2 },
            }),
            inputName: 'test',
          },
        },
      ]);
    });

    it('should set the correct attachment point for a redirect', () => {
      const e1 = resolveExtensionDefinition(
        createExtension({
          name: 'test',
          attachTo: { id: 'nonexistent', input: 'nonexistent' },
          inputs: {
            test: createExtensionInput([coreExtensionData.reactElement], {
              replaces: [{ id: 'replace', input: 'me' }],
            }),
          },
          output: [],
          factory: () => [],
        }),
      ) as Extension<unknown, unknown>;

      const e2 = resolveExtensionDefinition(
        createExtension({
          name: 'test-2',
          attachTo: { id: 'replace', input: 'me' },
          output: [],
          factory: () => [],
        }),
      ) as Extension<unknown, unknown>;

      const tree = resolveAppTree(
        'a',
        [
          {
            attachTo: e1.attachTo,
            id: 'a',
            extension: e1,
            disabled: false,
            plugin: baseSpec.plugin,
          },
          {
            attachTo: e2.attachTo,
            id: 'b',
            extension: e2,
            disabled: false,
            plugin: baseSpec.plugin,
          },
        ],
        collector,
      );

      expect(tree.root).toMatchInlineSnapshot(`
              {
                "attachments": {
                  "test": [
                    {
                      "attachments": undefined,
                      "id": "b",
                      "output": undefined,
                    },
                  ],
                },
                "id": "a",
                "output": undefined,
              }
          `);

      expect(tree.orphans).toMatchInlineSnapshot(`[]`);

      expect(String(tree.root)).toMatchInlineSnapshot(`
              "<a>
                test [
                  <b />
                ]
              </a>"
          `);
    });

    it('should not allow redirects for attachment points that already exist', () => {
      const e1 = resolveExtensionDefinition(
        createExtension({
          name: 'test',
          attachTo: { id: 'a', input: 'a' },
          inputs: {
            test: createExtensionInput([coreExtensionData.reactElement], {
              replaces: [{ id: 'test-2', input: 'test' }],
            }),
          },
          output: [],
          factory: () => [],
        }),
      ) as Extension<unknown, unknown>;

      const e2 = resolveExtensionDefinition(
        createExtension({
          name: 'test-2',
          attachTo: { id: 'b', input: 'b' },
          inputs: {
            test: createExtensionInput([coreExtensionData.reactElement]),
          },
          output: [],
          factory: () => [],
        }),
      ) as Extension<unknown, unknown>;

      const e3 = resolveExtensionDefinition(
        createExtension({
          name: 'test-3',
          attachTo: { id: 'test-2', input: 'test' },
          output: [],
          factory: () => [],
        }),
      ) as Extension<unknown, unknown>;

      const tree = resolveAppTree(
        'test-2',
        [
          {
            attachTo: e1.attachTo,
            id: e1.id,
            extension: e1,
            disabled: false,
            plugin: baseSpec.plugin,
          },
          {
            attachTo: e2.attachTo,
            id: e2.id,
            extension: e2,
            disabled: false,
            plugin: baseSpec.plugin,
          },
          {
            attachTo: e3.attachTo,
            id: e3.id,
            extension: e3,
            disabled: false,
            plugin: baseSpec.plugin,
          },
        ],
        collector,
      );

      expect(tree.nodes.get('test-3')?.edges.attachedTo?.node).toBe(
        tree.nodes.get('test-2'),
      );
    });
  });
});
