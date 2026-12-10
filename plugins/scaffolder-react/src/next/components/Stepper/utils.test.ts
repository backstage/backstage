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
import { hasErrors, mergeOmittedStepFormData } from './utils';

describe('hasErrors', () => {
  it('should return false for empty _errors', () => {
    expect(
      hasErrors({
        name: {
          __errors: [],
          addError: jest.fn(),
        },
      }),
    ).toBe(false);
  });

  it('should return true for a single error', () => {
    expect(
      hasErrors({
        name: {
          __errors: ['an error'],
          addError: jest.fn(),
        },
      }),
    ).toBe(true);
  });

  it('should return true for more than one error', () => {
    expect(
      hasErrors({
        name: {
          __errors: [],
          addError: jest.fn(),
        },
        general: {
          address: {
            __errors: [],
            addError: jest.fn(),
          },
          name: {
            __errors: ['something is broken here!'],
            addError: jest.fn(),
          },
        },
      }),
    ).toBe(true);
  });

  it('should not return false when the error is an empty object', () => {
    const errors = {
      something: {},
      otherThing: {},
      someName: {
        __errors: [
          'Accepts alphanumeric values along with _(underscore) and -(hyphen) as special characters',
        ],
        addError: jest.fn(),
      },
      someOtherName: {
        __errors: ['Must start with an alphabet & not contain .(period)'],
        addError: jest.fn(),
      },
      aName: {
        __errors: [],
        addError: jest.fn(),
      },
      bName: {
        __errors: [],
        addError: jest.fn(),
      },
      cName: {
        __errors: [],
        addError: jest.fn(),
      },
    };

    expect(hasErrors(errors)).toBe(true);
  });
});

describe('mergeOmittedStepFormData', () => {
  it('omits fields from active step subschemas while preserving other steps and external state', () => {
    const stepSchema = {
      definitions: {
        BranchA: {
          properties: {
            refField: { type: 'string' },
          },
        },
      },
      properties: {
        kind: { type: 'string' },
      },
      allOf: [
        {
          if: { properties: { kind: { const: 'a' } } },
          then: { $ref: '#/definitions/BranchA' },
        },
      ],
      dependencies: {
        kind: {
          oneOf: [
            {
              properties: {
                kind: { const: 'a' },
                depField: { type: 'string' },
                nestedObj: {
                  type: 'object',
                  properties: { inner: { type: 'string' } },
                },
              },
            },
          ],
        },
      },
    };

    const otherStepSchemas = [
      {
        properties: {
          fromOtherStep: { type: 'string' },
        },
      },
    ];

    expect(
      mergeOmittedStepFormData(
        {
          fromOtherStep: 'keep',
          unownedInitial: 'keep-too',
          kind: 'a',
          refField: 'drop-ref',
          depField: 'drop-dep',
          nestedObj: { inner: 'drop-nested' },
        },
        { kind: 'b' },
        stepSchema,
        otherStepSchemas,
      ),
    ).toEqual({
      fromOtherStep: 'keep',
      unownedInitial: 'keep-too',
      kind: 'b',
    });
  });

  it('preserves shared nested keys from other steps while omitting active step nested keys', () => {
    const stepSchema = {
      properties: {
        shared: {
          type: 'object',
          properties: {
            mode: { type: 'string' },
          },
          dependencies: {
            mode: {
              oneOf: [
                {
                  properties: {
                    mode: { const: 'a' },
                    aOnly: { type: 'string' },
                  },
                },
              ],
            },
          },
        },
      },
    };

    const otherStepSchemas = [
      {
        properties: {
          shared: {
            type: 'object',
            properties: {
              fromOtherStep: { type: 'string' },
              sharedAcrossSteps: { type: 'string' },
            },
          },
        },
      },
    ];

    expect(
      mergeOmittedStepFormData(
        {
          shared: {
            fromOtherStep: 'keep',
            sharedAcrossSteps: 'keep-shared',
            mode: 'a',
            aOnly: 'drop',
          },
        },
        { shared: { mode: 'b' } },
        stepSchema,
        otherStepSchemas,
      ),
    ).toEqual({
      shared: {
        fromOtherStep: 'keep',
        sharedAcrossSteps: 'keep-shared',
        mode: 'b',
      },
    });
  });

  it('handles recursive schemas without infinite recursion', () => {
    const recursiveSchema = {
      definitions: {
        Node: {
          type: 'object',
          properties: {
            label: { type: 'string' },
            mode: { type: 'string' },
            child: { $ref: '#/definitions/Node' },
          },
          dependencies: {
            mode: {
              oneOf: [
                {
                  properties: {
                    mode: { const: 'a' },
                    aOnly: { type: 'string' },
                  },
                },
              ],
            },
          },
        },
      },
      properties: {
        tree: { $ref: '#/definitions/Node' },
      },
    };

    const otherStepSchemas = [
      {
        properties: {
          otherField: { type: 'string' },
          tree: {
            type: 'object',
            properties: {
              fromOtherStep: { type: 'string' },
              child: {
                type: 'object',
                properties: {
                  fromOtherChild: { type: 'string' },
                },
              },
            },
          },
        },
      },
    ];

    expect(
      mergeOmittedStepFormData(
        {
          otherField: 'keep',
          tree: {
            fromOtherStep: 'keep-root',
            label: 'root',
            mode: 'a',
            aOnly: 'drop',
            child: {
              fromOtherChild: 'keep-child',
              mode: 'a',
              aOnly: 'drop-child',
            },
          },
        },
        {
          tree: {
            label: 'root',
            mode: 'b',
            child: {
              mode: 'b',
            },
          },
        },
        recursiveSchema,
        otherStepSchemas,
      ),
    ).toEqual({
      otherField: 'keep',
      tree: {
        fromOtherStep: 'keep-root',
        label: 'root',
        mode: 'b',
        child: {
          fromOtherChild: 'keep-child',
          mode: 'b',
        },
      },
    });
  });

  it('preserves shared array-of-objects and tuple fields from other steps while omitting inactive item branches', () => {
    const stepSchema = {
      properties: {
        itemsList: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              mode: { type: 'string' },
            },
            dependencies: {
              mode: {
                oneOf: [
                  {
                    properties: {
                      mode: { const: 'a' },
                      aOnly: { type: 'string' },
                    },
                  },
                ],
              },
            },
          },
        },
        tupleList: {
          type: 'array',
          items: [
            {
              type: 'object',
              properties: {
                secondFlag: { type: 'boolean' },
                tempField: { type: 'string' },
              },
            },
          ],
          additionalItems: {
            type: 'object',
            properties: {
              extraTemp: { type: 'string' },
            },
          },
        },
      },
    };

    const otherStepSchemas = [
      {
        properties: {
          itemsList: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                fromOtherStep: { type: 'string' },
              },
            },
          },
          tupleList: {
            type: 'array',
            items: [
              {
                type: 'object',
                properties: {
                  keepTuple0: { type: 'string' },
                },
              },
            ],
            additionalItems: {
              type: 'object',
              properties: {
                keepRest: { type: 'string' },
              },
            },
          },
        },
      },
    ];

    expect(
      mergeOmittedStepFormData(
        {
          itemsList: [
            { fromOtherStep: 's0-0', mode: 'a', aOnly: 'drop-0' },
            { fromOtherStep: 's0-1', mode: 'a', aOnly: 'drop-1' },
          ],
          tupleList: [
            { keepTuple0: 'k0', secondFlag: true, tempField: 'drop' },
            { keepRest: 'k1', extraTemp: 'drop-rest' },
          ],
        },
        {
          itemsList: [{ mode: 'b' }, { mode: 'b' }],
          tupleList: [{ secondFlag: false }, {}],
        },
        stepSchema,
        otherStepSchemas,
      ),
    ).toEqual({
      itemsList: [
        { fromOtherStep: 's0-0', mode: 'b' },
        { fromOtherStep: 's0-1', mode: 'b' },
      ],
      tupleList: [{ keepTuple0: 'k0', secondFlag: false }, { keepRest: 'k1' }],
    });
  });

  it('preserves values permitted by additionalProperties and additionalItems in other steps', () => {
    const stepSchema = {
      properties: {
        settings: {
          type: 'object',
          properties: {
            mode: { type: 'string' },
          },
          dependencies: {
            mode: {
              oneOf: [
                {
                  properties: {
                    mode: { const: 'a' },
                    foo: { type: 'string' },
                  },
                },
              ],
            },
          },
        },
        unsharedSettings: {
          type: 'object',
          properties: {
            mode: { type: 'string' },
          },
          dependencies: {
            mode: {
              oneOf: [
                {
                  properties: {
                    mode: { const: 'a' },
                    dropFoo: { type: 'string' },
                  },
                },
              ],
            },
          },
        },
        typedMap: {
          type: 'object',
          properties: {
            entry: {
              type: 'object',
              properties: {
                activeOnly: { type: 'string' },
              },
            },
          },
        },
        tupleWithExtras: {
          type: 'array',
          items: [{ type: 'object', properties: { a: { type: 'string' } } }],
          additionalItems: {
            type: 'object',
            properties: {
              extraDropped: { type: 'string' },
            },
          },
        },
      },
    };

    const otherStepSchemas = [
      {
        properties: {
          settings: {
            type: 'object',
            additionalProperties: true,
          },
          typedMap: {
            type: 'object',
            additionalProperties: {
              type: 'object',
              properties: {
                fromOtherStep: { type: 'string' },
              },
            },
          },
          tupleWithExtras: {
            type: 'array',
            items: [
              { type: 'object', properties: { keep0: { type: 'string' } } },
            ],
            additionalItems: true,
          },
        },
      },
    ];

    expect(
      mergeOmittedStepFormData(
        {
          settings: { mode: 'a', foo: 'keep-because-additionalProperties' },
          unsharedSettings: { mode: 'a', dropFoo: 'drop-me' },
          typedMap: {
            entry: { fromOtherStep: 'keep-mapped', activeOnly: 'drop-mapped' },
          },
          tupleWithExtras: [
            { keep0: 'k0', a: 'a1' },
            { extraDropped: 'keep-because-additionalItems-true' },
          ],
        },
        {
          settings: { mode: 'b' },
          unsharedSettings: { mode: 'b' },
          typedMap: { entry: {} },
          tupleWithExtras: [{ a: 'a2' }, {}],
        },
        stepSchema,
        otherStepSchemas,
      ),
    ).toEqual({
      settings: { mode: 'b', foo: 'keep-because-additionalProperties' },
      unsharedSettings: { mode: 'b' },
      typedMap: { entry: { fromOtherStep: 'keep-mapped' } },
      tupleWithExtras: [
        { keep0: 'k0', a: 'a2' },
        { extraDropped: 'keep-because-additionalItems-true' },
      ],
    });
  });
});
