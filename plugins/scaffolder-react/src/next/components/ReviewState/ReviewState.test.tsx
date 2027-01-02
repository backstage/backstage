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

import { ReviewState } from './ReviewState';
import { render, screen } from '@testing-library/react';
import { ParsedTemplateSchema } from '../../hooks/useTemplateSchema';

function reviewValue(label: string) {
  const term = screen
    .queryAllByRole('term')
    .find(element => element.textContent === label);
  return term?.nextElementSibling?.textContent;
}

describe('ReviewState', () => {
  it('should render the text as normal with no options', () => {
    const formState = {
      name: 'John Doe',
      test: 'bob',
    };

    render(<ReviewState formState={formState} schemas={[]} />);

    expect(reviewValue('Name')).toBe('John Doe');
    expect(reviewValue('Test')).toBe('bob');
  });

  it('should mask password ui:fields', () => {
    const formState = {
      name: 'John Doe',
      test: 'bob',
    };

    const schemas: ParsedTemplateSchema[] = [
      {
        mergedSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              'ui:widget': 'password',
            },
          },
        },
        schema: {},
        title: 'test',
        uiSchema: {},
        description: 'asd',
      },
    ];

    render(<ReviewState formState={formState} schemas={schemas} />);

    expect(reviewValue('Name')).toBe('******');
  });

  it('should mask fields that any step marks as secret', () => {
    const formState = {
      connection: { host: 'example.com', password: 'hunter2' },
    };

    const openStep: ParsedTemplateSchema = {
      mergedSchema: {
        type: 'object',
        properties: {
          connection: {
            type: 'object',
            properties: { host: { type: 'string' } },
            additionalProperties: true,
          },
        },
      },
      schema: {},
      title: 'open',
      uiSchema: {},
      description: 'open',
    };
    const secretStep: ParsedTemplateSchema = {
      mergedSchema: {
        type: 'object',
        properties: {
          connection: {
            type: 'object',
            properties: {
              password: { type: 'string', 'ui:widget': 'password' },
            },
          },
        },
      },
      schema: {},
      title: 'secret',
      uiSchema: {},
      description: 'secret',
    };

    const { rerender } = render(
      <ReviewState
        formState={formState}
        schemas={[openStep]}
        maskSchemas={[openStep, secretStep]}
      />,
    );

    expect(reviewValue('Connection > Password')).toBe('******');
    expect(reviewValue('Connection > Host')).toBe('example.com');
    expect(screen.queryByText('hunter2')).not.toBeInTheDocument();

    // The first step declaring the field no longer decides the mask
    rerender(
      <ReviewState formState={formState} schemas={[openStep, secretStep]} />,
    );

    expect(reviewValue('Connection > Password')).toBe('******');
    expect(screen.queryByText('hunter2')).not.toBeInTheDocument();

    // Objects shown as a whole still mask nested secrets from other steps
    const collapsedStep: ParsedTemplateSchema = {
      ...openStep,
      mergedSchema: {
        type: 'object',
        properties: {
          connection: {
            type: 'object',
            additionalProperties: true,
            'ui:backstage': { review: { explode: false } },
          },
        },
      },
    };
    rerender(
      <ReviewState
        formState={formState}
        schemas={[collapsedStep]}
        maskSchemas={[collapsedStep, secretStep]}
      />,
    );

    expect(screen.queryByText('hunter2')).not.toBeInTheDocument();
    expect(screen.getByText('example.com')).toBeInTheDocument();

    // Values with no visible schema still apply masks from other steps
    rerender(
      <ReviewState
        formState={{ ...formState, token: 'TOKEN_SECRET' }}
        schemas={[]}
        maskSchemas={[
          secretStep,
          {
            mergedSchema: {
              type: 'object',
              properties: { token: { type: 'string', 'ui:field': 'Secret' } },
            },
          },
        ]}
      />,
    );

    expect(screen.queryByText('hunter2')).not.toBeInTheDocument();
    expect(screen.queryByText('TOKEN_SECRET')).not.toBeInTheDocument();
    expect(screen.getByText('example.com')).toBeInTheDocument();

    // Array items still mask secrets from other steps
    rerender(
      <ReviewState
        formState={{
          connections: [
            { host: 'array.example.com', password: 'ARRAY_SECRET' },
          ],
        }}
        schemas={[]}
        maskSchemas={[
          {
            mergedSchema: {
              type: 'object',
              properties: {
                connections: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      password: { type: 'string', 'ui:widget': 'password' },
                    },
                  },
                },
              },
            },
          },
        ]}
      />,
    );

    expect(screen.queryByText('ARRAY_SECRET')).not.toBeInTheDocument();
    expect(screen.getByText(/array\.example\.com/)).toBeInTheDocument();

    // A custom review mask from another step is applied, but another step
    // setting show: false doesn't hide a field
    rerender(
      <ReviewState
        formState={formState}
        schemas={[openStep]}
        maskSchemas={[
          openStep,
          {
            mergedSchema: {
              type: 'object',
              properties: {
                connection: {
                  type: 'object',
                  properties: {
                    host: {
                      type: 'string',
                      'ui:backstage': { review: { show: false } },
                    },
                    password: {
                      type: 'string',
                      'ui:backstage': { review: { mask: 'HIDDEN' } },
                    },
                  },
                },
              },
            },
          },
        ]}
      />,
    );

    expect(reviewValue('Connection > Password')).toBe('HIDDEN');
    expect(reviewValue('Connection > Host')).toBe('example.com');
    expect(screen.queryByText('hunter2')).not.toBeInTheDocument();

    // A secret that another step also hides is masked, not shown or hidden
    rerender(
      <ReviewState
        formState={formState}
        schemas={[openStep]}
        maskSchemas={[
          openStep,
          {
            mergedSchema: {
              type: 'object',
              properties: {
                connection: {
                  type: 'object',
                  properties: {
                    password: {
                      type: 'string',
                      'ui:widget': 'password',
                      'ui:backstage': { review: { show: false } },
                    },
                  },
                },
              },
            },
          },
        ]}
      />,
    );

    expect(reviewValue('Connection > Password')).toBe('******');
    expect(screen.queryByText('hunter2')).not.toBeInTheDocument();
  });

  it('should hide from review if show is not set', async () => {
    const formState = {
      name: 'John Doe',
      test: 'bob',
      nest: {
        foo: 'bar',
      },
    };

    const schemas: ParsedTemplateSchema[] = [
      {
        mergedSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              'ui:widget': 'password',
              'ui:backstage': {
                review: {
                  show: false,
                },
              },
            },
            nest: {
              type: 'object',
              properties: {
                foo: {
                  type: 'string',
                  'ui:widget': 'password',
                  'ui:backstage': {
                    review: {
                      show: false,
                    },
                  },
                },
              },
            },
          },
        },
        schema: {},
        title: 'test',
        uiSchema: {},
        description: 'asd',
      },
    ];

    render(<ReviewState formState={formState} schemas={schemas} />);
    expect(screen.getAllByRole('term')).toHaveLength(1);
    expect(reviewValue('Name')).toBeUndefined();
    expect(reviewValue('Foo')).toBeUndefined();
  });

  it('should allow for masking an option with a set text', () => {
    const formState = {
      name: 'John Doe',
      test: 'bob',
      nest: {
        foo: 'bar',
      },
    };

    const schemas: ParsedTemplateSchema[] = [
      {
        mergedSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              'ui:widget': 'password',
              'ui:backstage': {
                review: {
                  mask: 'lols',
                },
              },
            },
            nest: {
              type: 'object',
              properties: {
                foo: {
                  type: 'string',
                  'ui:widget': 'password',
                  'ui:backstage': {
                    review: {
                      mask: 'lols',
                    },
                  },
                },
              },
            },
          },
        },
        schema: {},
        title: 'test',
        uiSchema: {},
        description: 'asd',
      },
    ];

    render(<ReviewState formState={formState} schemas={schemas} />);

    expect(reviewValue('Name')).toBe('lols');
    expect(reviewValue('Test')).toBe('bob');
    expect(reviewValue('Nest > Foo')).toBe('lols');
  });

  it('should display enum label from enumNames', async () => {
    const formState = {
      name: 'type2',
      nest: {
        foo: 'type2',
      },
    };

    const schemas: ParsedTemplateSchema[] = [
      {
        mergedSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              default: 'type1',
              enum: ['type1', 'type2', 'type3'],
              enumNames: ['Label-type1', 'Label-type2', 'Label-type3'],
            },
            nest: {
              type: 'object',
              properties: {
                foo: {
                  type: 'string',
                  default: 'type1',
                  enum: ['type1', 'type2', 'type3'],
                  enumNames: ['Label-type1', 'Label-type2', 'Label-type3'],
                },
              },
            },
          },
        },
        schema: {},
        title: 'test',
        uiSchema: {},
        description: 'asd',
      },
    ];

    render(<ReviewState formState={formState} schemas={schemas} />);

    expect(reviewValue('Name')).toBe('Label-type2');
    expect(reviewValue('Nest > Foo')).toBe('Label-type2');
  });

  it('should display enum value if no corresponding enumNames', async () => {
    const formState = {
      name: 'type4',
    };

    const schemas: ParsedTemplateSchema[] = [
      {
        mergedSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              default: 'type1',
              enum: ['type1', 'type2', 'type3', 'type4'],
              enumNames: ['Label-type1', 'Label-type2', 'Label-type3'],
            },
          },
        },
        schema: {},
        title: 'test',
        uiSchema: {},
        description: 'asd',
      },
    ];

    render(<ReviewState formState={formState} schemas={schemas} />);

    expect(reviewValue('Name')).toBe('type4');
  });

  it('should display object in separate rows', async () => {
    const formState = {
      name: {
        foo: 'type3',
        bar: 'type4',
      },
    };

    const schemas: ParsedTemplateSchema[] = [
      {
        mergedSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'object',
              properties: {
                foo: {
                  type: 'string',
                  default: 'type1',
                },
                bar: {
                  type: 'string',
                  default: 'type2',
                },
              },
            },
          },
        },
        schema: {},
        title: 'test',
        uiSchema: {},
      },
    ];

    render(<ReviewState formState={formState} schemas={schemas} />);

    expect(reviewValue('Name > Foo')).toBe('type3');
    expect(reviewValue('Name > Bar')).toBe('type4');
  });

  it('should display nested objects in separate rows', async () => {
    const formState = {
      name: {
        foo: 'type3',
        bar: 'type4',
        example: {
          test: 'type6',
          foo: 'type7',
        },
      },
    };

    const schemas: ParsedTemplateSchema[] = [
      {
        mergedSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'object',
              properties: {
                foo: {
                  type: 'string',
                  default: 'type1',
                },
                bar: {
                  type: 'string',
                  default: 'type2',
                },
                example: {
                  type: 'object',
                  properties: {
                    test: {
                      type: 'string',
                    },
                    foo: {
                      type: 'string',
                    },
                  },
                },
              },
            },
          },
        },
        schema: {},
        title: 'test',
        uiSchema: {},
      },
    ];

    render(<ReviewState formState={formState} schemas={schemas} />);

    expect(reviewValue('Name > Foo')).toBe('type3');
    expect(reviewValue('Name > Bar')).toBe('type4');
    expect(reviewValue('Name > Example > Test')).toBe('type6');
    expect(reviewValue('Name > Example > Foo')).toBe('type7');
  });

  it('should display partially nested objects', async () => {
    const formState = {
      name: {
        foo: 'type3',
        bar: 'type4',
        example: {
          test: 'type6',
        },
      },
    };

    const schemas: ParsedTemplateSchema[] = [
      {
        mergedSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'object',
              properties: {
                foo: {
                  type: 'string',
                  default: 'type1',
                },
                bar: {
                  type: 'string',
                  default: 'type2',
                },
                example: {
                  type: 'object',
                  'ui:backstage': {
                    review: {
                      explode: false,
                    },
                  },
                  properties: {
                    test: {
                      type: 'string',
                    },
                  },
                },
              },
            },
          },
        },
        schema: {},
        title: 'test',
        uiSchema: {},
      },
    ];

    render(<ReviewState formState={formState} schemas={schemas} />);

    expect(reviewValue('Name > Foo')).toBe('type3');
    expect(reviewValue('Name > Bar')).toBe('type4');
    expect(reviewValue('Name > Example > Test')).toBeUndefined();
  });

  it('should allow using the title property', async () => {
    const formState = {
      foo: 'test',
    };

    const schemas: ParsedTemplateSchema[] = [
      {
        mergedSchema: {
          type: 'object',
          properties: {
            foo: {
              type: 'string',
              title: 'Test Thing',
            },
          },
        },
        schema: {},
        title: 'test',
        uiSchema: {},
      },
    ];

    render(<ReviewState formState={formState} schemas={schemas} />);

    expect(reviewValue('Test Thing')).toBe('test');
  });

  it('should allow custom review name', async () => {
    const formState = {
      foo: 'test',
      providedAPIs: 'api1,api2',
    };

    const schemas: ParsedTemplateSchema[] = [
      {
        mergedSchema: {
          type: 'object',
          properties: {
            foo: {
              type: 'string',
              'ui:backstage': {
                review: {
                  name: 'Bar',
                },
              },
            },
            providedAPIs: {
              type: 'string',
              'ui:backstage': {
                review: {
                  name: 'Provided APIs',
                },
              },
            },
          },
        },
        schema: {},
        title: 'test',
        uiSchema: {},
      },
    ];

    render(<ReviewState formState={formState} schemas={schemas} />);

    expect(reviewValue('Bar')).toBe('test');
    expect(reviewValue('Foo')).toBeUndefined();
    expect(reviewValue('Provided APIs')).toBe('api1,api2');
  });

  it('should handle options in multiple schemas', async () => {
    const formState = {
      foo1: 'bar1',
      foo2: 'bar2',
      foo3: {
        foo4: 'bar4',
      },
      foo5: 'bar5',
    };

    const schemas: ParsedTemplateSchema[] = [
      {
        mergedSchema: {
          type: 'object',
          properties: {
            foo1: {
              type: 'string',
              'ui:backstage': {
                review: {
                  name: 'Test 1',
                },
              },
            },
          },
        },
        schema: {},
        title: 'Schema 1',
        uiSchema: {},
      },
      {
        mergedSchema: {
          type: 'object',
          properties: {
            foo2: {
              type: 'string',
              'ui:backstage': {
                review: {
                  name: 'Test 2',
                },
              },
            },
            foo3: {
              type: 'object',
              properties: {
                foo4: {
                  type: 'string',
                  'ui:backstage': {
                    review: {
                      name: 'Test 4',
                    },
                  },
                },
              },
            },
          },
        },
        schema: {},
        title: 'Schema 2',
        uiSchema: {},
      },
      {
        mergedSchema: {
          type: 'object',
          dependencies: {
            foo1: {
              oneOf: [
                {
                  properties: {
                    foo5: {
                      type: 'string',
                      'ui:backstage': {
                        review: {
                          name: 'Test 5',
                        },
                      },
                    },
                  },
                },
              ],
            },
          },
        },
        schema: {},
        title: 'Schema 3',
        uiSchema: {},
      },
    ];

    render(<ReviewState formState={formState} schemas={schemas} />);

    // handles options in first schema
    expect(reviewValue('Test 1')).toBe('bar1');

    // handles options in second schema
    expect(reviewValue('Test 2')).toBe('bar2');

    // handles options for nested object in second schema
    expect(reviewValue('Test 4')).toBe('bar4');

    // handles options for property in dependencies in third schema
    expect(reviewValue('Test 5')).toBe('bar5');
  });

  it('should mask secrets nested in arrays and unexploded objects', () => {
    const password = { type: 'string', 'ui:widget': 'password' };
    const formState = {
      tokens: ['secret-1', 'secret-2'],
      settings: { user: 'bob', token: 'secret-3', internal: 'secret-4' },
      services: [{ name: 'github', apiKey: 'secret-5' }],
    };

    const schemas: ParsedTemplateSchema[] = [
      {
        mergedSchema: {
          type: 'object',
          properties: {
            tokens: { type: 'array', items: password },
            settings: {
              type: 'object',
              'ui:backstage': { review: { explode: false } },
              properties: {
                user: { type: 'string' },
                token: password,
                internal: {
                  type: 'string',
                  'ui:backstage': { review: { show: false } },
                },
              },
            },
            services: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  apiKey: {
                    type: 'string',
                    'ui:backstage': { review: { mask: '<hidden>' } },
                  },
                },
              },
            },
          },
        },
        schema: {},
        title: 'test',
        uiSchema: {},
      },
    ];

    const { queryByText, getAllByText, getByText } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    expect(queryByText(/secret-/)).not.toBeInTheDocument();
    expect(getAllByText('******')).toHaveLength(3);
    expect(getByText('<hidden>')).toBeInTheDocument();
    expect(getByText('bob')).toBeInTheDocument();
    expect(getByText('github')).toBeInTheDocument();
  });

  it('should mask, hide and label fields whose names contain "/" or "~"', () => {
    const formState = {
      'api/token': 's3cret',
      'a~1b': 'pw',
      'a%20b': 'pw2',
      nest: {
        'aws/key': 'AKIA...',
        'gcp/secret': 'hidden-value',
      },
      keep: 'visible',
    };

    const schemas: ParsedTemplateSchema[] = [
      {
        mergedSchema: {
          type: 'object',
          properties: {
            'api/token': {
              type: 'string',
              title: 'Slash token',
              'ui:widget': 'password',
            },
            'a~1b': {
              type: 'string',
              'ui:backstage': {
                review: {
                  mask: 'masked!',
                },
              },
            },
            'a%20b': {
              type: 'string',
              'ui:widget': 'password',
            },
            nest: {
              type: 'object',
              properties: {
                'aws/key': {
                  type: 'string',
                  'ui:widget': 'password',
                },
                'gcp/secret': {
                  type: 'string',
                  'ui:backstage': {
                    review: {
                      show: false,
                    },
                  },
                },
              },
            },
            keep: {
              type: 'string',
            },
          },
        },
        schema: {},
        title: 'test',
        uiSchema: {},
      },
    ];

    const { queryByText } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    // secrets are never rendered in plain text
    expect(queryByText(/s3cret|AKIA|hidden-value|pw/)).not.toBeInTheDocument();

    // each field resolves its own schema's mask, title and review options
    expect(reviewValue('Slash token')).toBe('******');
    expect(reviewValue('A 1 B')).toBe('masked!');
    expect(reviewValue('A 20 B')).toBe('******');
    expect(reviewValue('Nest > Aws Key')).toBe('******');

    // show: false hides the field entirely
    expect(reviewValue('Nest > Gcp Secret')).toBeUndefined();
    expect(queryByText('hidden-value')).not.toBeInTheDocument();

    // ordinary fields are unaffected
    expect(reviewValue('Keep')).toBe('visible');
  });

  it('should mask secrets behind special-character keys in unexploded objects and arrays', () => {
    const formState = {
      config: {
        'aws/key': 'secret-slash',
        'gcp~secret': 'secret-tilde',
        plain: 'visible',
      },
      creds: [{ 'api/token': 'secret-token', user: 'bob' }],
    };

    const schemas: ParsedTemplateSchema[] = [
      {
        mergedSchema: {
          type: 'object',
          properties: {
            config: {
              type: 'object',
              'ui:backstage': { review: { explode: false } },
              properties: {
                'aws/key': { type: 'string', 'ui:widget': 'password' },
                'gcp~secret': {
                  type: 'string',
                  'ui:backstage': { review: { mask: '<masked>' } },
                },
                plain: { type: 'string' },
              },
            },
            creds: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  'api/token': { type: 'string', 'ui:widget': 'password' },
                  user: { type: 'string' },
                },
              },
            },
          },
        },
        schema: {},
        title: 'test',
        uiSchema: {},
      },
    ];

    const { queryByText, getAllByText, getByText } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    // secrets nested behind escaped keys are never rendered in plain text
    expect(queryByText(/secret-/)).not.toBeInTheDocument();
    expect(getAllByText('******')).toHaveLength(2);
    expect(getByText('<masked>')).toBeInTheDocument();
    expect(getByText('visible')).toBeInTheDocument();
    expect(getByText('bob')).toBeInTheDocument();
  });
});
