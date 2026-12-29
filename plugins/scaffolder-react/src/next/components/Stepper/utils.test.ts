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
import { customizeValidator } from '@internal/rjsf-validator';
import { hasErrors, mergeOmittedStepFormData } from './utils';
import { FormValidation } from './createAsyncValidators';

describe('hasErrors', () => {
  it('recognizes schema errors on the root object as well as individual fields', () => {
    const { errorSchema } = customizeValidator().validateFormData(
      { mode: 'blocked' },
      {
        not: { properties: { mode: { const: 'blocked' } }, required: ['mode'] },
      },
    );
    expect(hasErrors(errorSchema as FormValidation)).toBe(true);
    expect(hasErrors({ __errors: [] } as unknown as FormValidation)).toBe(
      false,
    );
  });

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

  it('preserves top-level keys declared in another visible step when omitted from next', () => {
    const stepSchema = {
      properties: {
        mode: { type: 'string' },
      },
      dependencies: {
        mode: {
          oneOf: [
            {
              properties: {
                mode: { const: 'a' },
                sharedAcrossSteps: { type: 'string' },
                aOnly: { type: 'string' },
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
          sharedAcrossSteps: { type: 'string' },
        },
      },
    ];

    expect(
      mergeOmittedStepFormData(
        {
          fromOtherStep: 'keep',
          sharedAcrossSteps: 'keep-shared',
          mode: 'a',
          aOnly: 'drop',
        },
        { mode: 'b' },
        stepSchema,
        otherStepSchemas,
      ),
    ).toEqual({
      fromOtherStep: 'keep',
      sharedAcrossSteps: 'keep-shared',
      mode: 'b',
    });
  });

  it('resolves chained and escaped references when collecting omitted fields', () => {
    const stepSchema = {
      definitions: {
        Alias: { $ref: '#/definitions/Branch' },
        Branch: { properties: { branchField: { type: 'string' } } },
        'a/b~c d': { properties: { escapedField: { type: 'string' } } },
      },
      allOf: [
        { $ref: '#/definitions/Alias' },
        { $ref: '#/definitions/a~1b~0c%20d' },
        { $ref: '#' },
      ],
    };

    expect(
      mergeOmittedStepFormData(
        { branchField: 'drop', escapedField: 'drop', otherStep: 'keep' },
        {},
        stepSchema,
        [],
      ),
    ).toEqual({ otherStep: 'keep' });
  });

  it('ignores unresolvable references while still collecting declared fields', () => {
    const stepSchema = {
      definitions: {
        Loop: { $ref: '#/definitions/Loop' },
      },
      properties: { field: { type: 'string' } },
      allOf: [
        { $ref: '#/definitions/Missing' },
        { $ref: 'https://example.com/schema.json' },
        { $ref: '#/definitions/%invalid' },
        { $ref: '#/definitions/Loop' },
      ],
    };

    expect(
      mergeOmittedStepFormData(
        { field: 'drop', otherStep: 'keep' },
        {},
        stepSchema,
        [],
      ),
    ).toEqual({ otherStep: 'keep' });
  });

  it('handles recursive schemas without infinite recursion', () => {
    const recursiveSchema = {
      definitions: {
        Loop: {
          type: 'object',
          properties: {
            aOnly: { type: 'string' },
          },
          allOf: [{ $ref: '#/definitions/Loop' }],
        },
      },
      properties: {
        mode: { type: 'string' },
      },
      dependencies: {
        mode: {
          oneOf: [
            {
              properties: { mode: { const: 'a' } },
              $ref: '#/definitions/Loop',
            },
          ],
        },
      },
    };

    expect(
      mergeOmittedStepFormData(
        {
          fromOtherStep: 'keep',
          mode: 'a',
          aOnly: 'drop',
        },
        { mode: 'b' },
        recursiveSchema,
        [{ properties: { fromOtherStep: { type: 'string' } } }],
      ),
    ).toEqual({
      fromOtherStep: 'keep',
      mode: 'b',
    });
  });
});
