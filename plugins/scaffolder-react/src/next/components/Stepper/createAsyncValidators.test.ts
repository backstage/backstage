/*
 * Copyright 2022 The Backstage Authors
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
import { JsonObject } from '@backstage/types';
import { CustomFieldValidator } from '../../../extensions';
import { createAsyncValidators } from './createAsyncValidators';

describe('createAsyncValidators', () => {
  it('should call the correct functions for validation', async () => {
    const schema: JsonObject = {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          'ui:field': 'NameField',
        },
        address: {
          type: 'object',
          'ui:field': 'AddressField',
          properties: {
            street: {
              type: 'string',
            },
            postcode: {
              type: 'string',
            },
          },
        },
      },
    };

    const validators = { NameField: jest.fn(), AddressField: jest.fn() };

    const validate = createAsyncValidators(schema, validators, {
      apiHolder: { get: jest.fn() },
    });

    await validate({
      name: 'asd',
      address: { street: 'street', postcode: 'postcode' },
    });

    expect(validators.NameField).toHaveBeenCalled();
    expect(validators.AddressField).toHaveBeenCalled();
  });

  it('should call the validator function with the correct schema in the context', async () => {
    const schema: JsonObject = {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          'ui:options': {
            bob: true,
          },
          pattern: 'lols',
          'ui:field': 'NameField',
        },
        address: {
          type: 'object',
          'ui:field': 'AddressField',
          properties: {
            street: {
              type: 'string',
            },
            postcode: {
              type: 'string',
            },
          },
        },
      },
    };

    const validators = { NameField: jest.fn(), AddressField: jest.fn() };

    const validate = createAsyncValidators(schema, validators, {
      apiHolder: { get: jest.fn() },
    });

    await validate({
      name: 'asd',
      address: { street: 'street', postcode: 'postcode' },
    });

    expect(validators.NameField).toHaveBeenCalledWith(
      'asd',
      expect.anything(),
      expect.objectContaining({
        schema: {
          type: 'string',
          pattern: 'lols',
        },
        uiSchema: {
          'ui:options': {
            bob: true,
          },
          'ui:field': 'NameField',
        },
      }),
    );

    expect(validators.AddressField).toHaveBeenCalledWith(
      { street: 'street', postcode: 'postcode' },
      expect.anything(),
      expect.objectContaining({
        schema: {
          type: 'object',
          properties: {
            street: {
              type: 'string',
            },
            postcode: {
              type: 'string',
            },
          },
        },
        uiSchema: {
          'ui:field': 'AddressField',
          street: {},
          postcode: {},
        },
      }),
    );
  });

  it('should return the correct errors to the frontend', async () => {
    const schema: JsonObject = {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          'ui:field': 'NameField',
        },
        address: {
          type: 'object',
          'ui:field': 'AddressField',
          properties: {
            street: {
              type: 'string',
            },
            postcode: {
              type: 'string',
            },
          },
        },
      },
    };

    const NameField: CustomFieldValidator<string> = (value, { addError }) => {
      if (!value) {
        addError('something is broken here!');
      }
    };

    const AddressField: CustomFieldValidator<{
      street?: string;
      postcode?: string;
    }> = (value, { addError }) => {
      if (!value.postcode) {
        addError('postcode is missing!');
      }

      if (!value.street) {
        addError('street is missing here!');
      }
    };

    const validate = createAsyncValidators(
      schema,
      {
        NameField: NameField as CustomFieldValidator<unknown>,
        AddressField: AddressField as CustomFieldValidator<unknown>,
      },
      {
        apiHolder: { get: jest.fn() },
      },
    );

    await expect(
      validate({
        name: 'asd',
        address: { street: 'street', postcode: 'postcode' },
      }),
    ).resolves.toEqual({
      name: expect.objectContaining({
        __errors: [],
      }),
      address: expect.objectContaining({
        __errors: [],
      }),
    });

    await expect(
      validate({
        name: 'asd',
        address: { street: '', postcode: 'postcode' },
      }),
    ).resolves.toEqual({
      name: expect.objectContaining({
        __errors: [],
      }),
      address: expect.objectContaining({
        __errors: ['street is missing here!'],
      }),
    });

    await expect(
      validate({
        name: '',
        address: { street: '', postcode: '' },
      }),
    ).resolves.toEqual({
      name: expect.objectContaining({
        __errors: ['something is broken here!'],
      }),
      address: expect.objectContaining({
        __errors: ['postcode is missing!', 'street is missing here!'],
      }),
    });
  });

  it('should run validation on complex nested schemas', async () => {
    const schema: JsonObject = {
      title: 'Select component',
      properties: {
        actionType: {
          title: 'action type',
          type: 'string',
          description: 'Select the action type',
          enum: ['newThing', 'existingThing'],
          enumNames: ['New thing', 'Existing thing'],
          default: 'newThing',
        },
      },
      required: ['actionType'],
      dependencies: {
        actionType: {
          oneOf: [
            {
              properties: {
                actionType: {
                  enum: ['newThing'],
                },
                general: {
                  title: 'General',
                  type: 'object',
                  properties: {
                    address: {
                      type: 'object',
                      'ui:field': 'AddressField',
                      properties: {
                        street: {
                          type: 'string',
                        },
                        postcode: {
                          type: 'string',
                        },
                      },
                    },
                    name: {
                      title: 'Name',
                      type: 'string',
                      'ui:field': 'NameField',
                    },
                  },
                },
              },
            },
            {
              properties: {
                actionType: {
                  enum: ['existingThing'],
                },
                thingId: {
                  title: 'Thing id',
                  type: 'string',
                  description: 'Enter thing id',
                },
              },
            },
          ],
        },
      },
    };

    const AddressField: CustomFieldValidator<{
      street?: string;
      postcode?: string;
    }> = (value, { addError }) => {
      if (!value.postcode) {
        addError('postcode is missing!');
      }

      if (!value.street) {
        addError('street is missing here!');
      }
    };

    const NameField: CustomFieldValidator<string> = (value, { addError }) => {
      if (!value) {
        addError('something is broken here!');
      }
    };

    const validators = {
      AddressField: AddressField as CustomFieldValidator<unknown>,
      NameField: NameField as CustomFieldValidator<unknown>,
    };

    const validate = createAsyncValidators(schema, validators, {
      apiHolder: { get: jest.fn() },
    });

    await expect(
      validate({
        actionType: 'newThing',
        general: {
          address: {
            street: 'street',
            postcode: 'postcode',
          },
          name: undefined,
        },
      }),
    ).resolves.toEqual({
      general: {
        address: expect.objectContaining({
          __errors: [],
        }),
        name: expect.objectContaining({
          __errors: ['something is broken here!'],
        }),
      },
    });
  });

  it('should call a validator for array property from a custom field extension', async () => {
    const schema: JsonObject = {
      type: 'object',
      properties: {
        tags: {
          title: 'Tags',
          type: 'array',
          items: {
            type: 'string',
            'ui:field': 'TagField',
          },
        },
      },
    };

    const validators = { TagField: jest.fn() };

    const validate = createAsyncValidators(schema, validators, {
      apiHolder: { get: jest.fn() },
    });

    await validate({
      tags: ['tag-1', 'tag-2'],
    });

    expect(validators.TagField).toHaveBeenCalled();
  });

  it('should does not call a validator if no ui field specified', async () => {
    const schema: JsonObject = {
      type: 'object',
      properties: {
        tags: {
          title: 'Tags',
          type: 'array',
          items: {
            type: 'string',
          },
        },
      },
    };

    const validators = { TagField: jest.fn() };

    const validate = createAsyncValidators(schema, validators, {
      apiHolder: { get: jest.fn() },
    });

    await validate({
      tags: ['asd', 'asd$'],
    });

    expect(validators.TagField).not.toHaveBeenCalled();
  });

  it('should call validator for array object property from a custom field extension', async () => {
    const validationErrors = [] as string[];

    const schema: JsonObject = {
      type: 'object',
      properties: {
        links: {
          title: 'Links',
          type: 'array',
          items: {
            type: 'object',
            required: ['url', 'title', 'icon'],
            properties: {
              url: {
                title: 'url',
                description: 'url',
                type: 'object',
                'ui:field': 'CustomLinkField',
              },
            },
          },
        },
      },
    };

    const validators = {
      CustomLinkField: jest.fn((input: unknown) => {
        const regex = /https?:\/\/(\S+)/;

        if (!regex.test(String(input))) {
          validationErrors.push(
            `Url ${input} is invalid. Urls must start with http:// or https://`,
          );
        }
      }),
    };

    const validate = createAsyncValidators(schema, validators, {
      apiHolder: { get: jest.fn() },
    });

    await validate({
      links: [{ url: 'http://my-url.spotify.com' }],
    });

    expect(validators.CustomLinkField).toHaveBeenCalledWith(
      'http://my-url.spotify.com',
      expect.anything(),
      expect.anything(),
    );
    expect(validationErrors).toEqual([]);
  });

  it('should validate each item field separately in an array of objects', async () => {
    const schema: JsonObject = {
      type: 'object',
      properties: {
        owners: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              primary: { type: 'string', 'ui:field': 'EntityRefField' },
              secondary: { type: 'string', 'ui:field': 'EntityRefField' },
              note: { type: 'string' },
              hasBackup: { type: 'boolean' },
            },
            dependencies: {
              hasBackup: {
                properties: {
                  backup: { type: 'string', 'ui:field': 'EntityRefField' },
                },
              },
            },
          },
        },
        tags: {
          type: 'array',
          items: { type: 'object' },
        },
      },
    };

    const validators = {
      EntityRefField: jest.fn(
        (value: unknown, { addError }: { addError: (msg: string) => void }) => {
          if (!String(value).includes(':')) {
            addError(`${value} is not a valid entity ref`);
          }
        },
      ),
    };

    const validate = createAsyncValidators(
      schema,
      validators as Record<string, CustomFieldValidator<unknown>>,
      {
        apiHolder: { get: jest.fn() },
      },
    );

    await expect(
      validate({
        owners: [
          {
            primary: 'bad',
            secondary: 'user:default/b',
            note: 'x',
            hasBackup: true,
            backup: 'user:default/e',
          },
          {
            primary: 'user:default/c',
            secondary: 'user:default/d',
            hasBackup: true,
            backup: 'bad-backup',
          },
        ],
        tags: [{ name: 'tag' }],
      }),
    ).resolves.toEqual({
      owners: {
        0: {
          primary: expect.objectContaining({
            __errors: ['bad is not a valid entity ref'],
          }),
          secondary: expect.objectContaining({ __errors: [] }),
          backup: expect.objectContaining({ __errors: [] }),
        },
        1: {
          primary: expect.objectContaining({ __errors: [] }),
          secondary: expect.objectContaining({ __errors: [] }),
          backup: expect.objectContaining({
            __errors: ['bad-backup is not a valid entity ref'],
          }),
        },
      },
      tags: { 0: {} },
    });

    expect(validators.EntityRefField).toHaveBeenCalledTimes(6);
    expect(
      validators.EntityRefField.mock.calls.map(([value]) => value),
    ).toEqual([
      'bad',
      'user:default/b',
      'user:default/c',
      'user:default/d',
      'user:default/e',
      'bad-backup',
    ]);
  });

  it('should validate field in the dependencies in an array field', async () => {
    const schema: JsonObject = {
      title: 'Make a choice',
      properties: {
        myArray: {
          type: 'array',
          title: 'Array',
          items: {
            type: 'object',
            required: ['selector'],
            properties: {
              selector: {
                title: 'Selector',
                type: 'string',
                enum: ['Choice 1', 'Choice 2'],
              },
            },
            dependencies: {
              selector: {
                oneOf: [
                  { properties: { selector: { enum: ['Choice 1'] } } },
                  {
                    properties: {
                      selector: { enum: ['Choice 2'] },
                      customValidatedField: {
                        title: 'Custom validated field',
                        type: 'string',
                        'ui:field': 'ValidateKebabCase',
                      },
                    },
                  },
                ],
              },
            },
          },
        },
      },
    };

    const validatorsForChoice1 = { ValidateKebabCase: jest.fn() };

    const validateChoice1 = createAsyncValidators(
      schema,
      validatorsForChoice1,
      {
        apiHolder: { get: jest.fn() },
      },
    );

    await validateChoice1({
      myArray: [{ selector: 'Choice 1' }],
    });

    expect(validatorsForChoice1.ValidateKebabCase).not.toHaveBeenCalled();

    const validatorsForChoice2 = {
      ValidateKebabCase: jest.fn(
        (value: unknown, { addError }: { addError: (msg: string) => void }) => {
          if (!/^[a-z]+(-[a-z]+)*$/.test(String(value))) {
            addError(`${value} is not kebab-case`);
          }
        },
      ),
    };

    const validateChoice2 = createAsyncValidators(
      schema,
      validatorsForChoice2 as Record<string, CustomFieldValidator<unknown>>,
      {
        apiHolder: { get: jest.fn() },
      },
    );

    const result = await validateChoice2({
      myArray: [
        { selector: 'Choice 2', customValidatedField: 'apple' },
        { selector: 'Choice 2', customValidatedField: 'Not Kebab' },
      ],
    });

    expect(validatorsForChoice2.ValidateKebabCase).toHaveBeenCalledTimes(2);
    expect(result).toEqual({
      myArray: {
        0: {
          customValidatedField: expect.objectContaining({ __errors: [] }),
        },
        1: {
          customValidatedField: expect.objectContaining({
            __errors: ['Not Kebab is not kebab-case'],
          }),
        },
      },
    });
  });
});
