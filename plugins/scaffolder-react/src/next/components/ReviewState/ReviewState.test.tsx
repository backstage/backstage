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

describe('ReviewState', () => {
  it('should render the text as normal with no options', () => {
    const formState = {
      name: 'John Doe',
      test: 'bob',
    };

    const { getByRole } = render(
      <ReviewState formState={formState} schemas={[]} />,
    );

    expect(getByRole('row', { name: 'Name John Doe' })).toBeInTheDocument();
    expect(getByRole('row', { name: 'Test bob' })).toBeInTheDocument();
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

    const { getByRole } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    expect(getByRole('row', { name: 'Name ******' })).toBeInTheDocument();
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

    expect(
      screen.getByRole('row', { name: 'Connection > Password ******' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('row', { name: 'Connection > Host example.com' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('hunter2')).not.toBeInTheDocument();

    // The first step declaring the field no longer decides the mask
    rerender(
      <ReviewState formState={formState} schemas={[openStep, secretStep]} />,
    );

    expect(
      screen.getByRole('row', { name: 'Connection > Password ******' }),
    ).toBeInTheDocument();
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

    expect(
      screen.getByRole('row', { name: 'Connection > Password HIDDEN' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('row', { name: 'Connection > Host example.com' }),
    ).toBeInTheDocument();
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

    expect(
      screen.getByRole('row', { name: 'Connection > Password ******' }),
    ).toBeInTheDocument();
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

    const { queryByRole, getAllByRole } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );
    expect(getAllByRole('row').length).toEqual(1);
    expect(queryByRole('row', { name: 'Name ******' })).not.toBeInTheDocument();
    expect(queryByRole('row', { name: 'Foo ******' })).not.toBeInTheDocument();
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

    const { getByRole } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    expect(getByRole('row', { name: 'Name lols' })).toBeInTheDocument();
    expect(getByRole('row', { name: 'Test bob' })).toBeInTheDocument();
    expect(getByRole('row', { name: 'Nest > Foo lols' })).toBeInTheDocument();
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

    const { queryByRole } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    expect(
      queryByRole('row', { name: 'Name Label-type2' }),
    ).toBeInTheDocument();
    expect(
      queryByRole('row', { name: 'Nest > Foo Label-type2' }),
    ).toBeInTheDocument();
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

    const { queryByRole } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    expect(queryByRole('row', { name: 'Name type4' })).toBeInTheDocument();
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

    const { queryByRole } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    expect(
      queryByRole('row', { name: 'Name > Foo type3' }),
    ).toBeInTheDocument();
    expect(
      queryByRole('row', { name: 'Name > Bar type4' }),
    ).toBeInTheDocument();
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

    const { queryByRole } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    expect(
      queryByRole('row', { name: 'Name > Foo type3' }),
    ).toBeInTheDocument();
    expect(
      queryByRole('row', { name: 'Name > Bar type4' }),
    ).toBeInTheDocument();
    expect(
      queryByRole('row', { name: 'Name > Example > Test type6' }),
    ).toBeInTheDocument();
    expect(
      queryByRole('row', { name: 'Name > Example > Foo type7' }),
    ).toBeInTheDocument();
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

    const { queryByRole } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    expect(
      queryByRole('row', { name: 'Name > Foo type3' }),
    ).toBeInTheDocument();
    expect(
      queryByRole('row', { name: 'Name > Bar type4' }),
    ).toBeInTheDocument();
    expect(
      queryByRole('row', { name: 'Name > Example > Test type6' }),
    ).not.toBeInTheDocument();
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

    const { queryByRole } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    expect(queryByRole('row', { name: 'Test Thing test' })).toBeInTheDocument();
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

    const { queryByRole } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    expect(queryByRole('row', { name: 'Bar test' })).toBeInTheDocument();
    expect(queryByRole('row', { name: 'Foo test' })).not.toBeInTheDocument();
    expect(
      queryByRole('row', { name: 'Provided APIs api1,api2' }),
    ).toBeInTheDocument();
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

    const { queryByRole } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    // handles options in first schema
    expect(queryByRole('row', { name: 'Test 1 bar1' })).toBeInTheDocument();

    // handles options in second schema
    expect(queryByRole('row', { name: 'Test 2 bar2' })).toBeInTheDocument();

    // handles options for nested object in second schema
    expect(queryByRole('row', { name: 'Test 4 bar4' })).toBeInTheDocument();

    // handles options for property in dependencies in third schema
    expect(queryByRole('row', { name: 'Test 5 bar5' })).toBeInTheDocument();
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

  it('should escape slashes and tildes in field names when resolving review options', () => {
    const formState = {
      'api/token': 'top-secret',
      'a~b': 'tilde-secret',
      'api/config': {
        token: 'exploded-secret',
        visible: 'ok',
      },
      credentials: {
        'user/name': 'bob',
        'api~1key': 'nested-secret',
        'hidden/field': 'should-not-show',
      },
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
            'a~b': {
              type: 'string',
              'ui:field': 'Secret',
            },
            'api/config': {
              type: 'object',
              properties: {
                token: { type: 'string', 'ui:widget': 'password' },
                visible: { type: 'string' },
              },
            },
            credentials: {
              type: 'object',
              'ui:backstage': { review: { explode: false } },
              properties: {
                'user/name': { type: 'string' },
                'api~1key': {
                  type: 'string',
                  'ui:backstage': { review: { mask: '<hidden>' } },
                },
                'hidden/field': {
                  type: 'string',
                  'ui:backstage': { review: { show: false } },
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

    const { getByRole, getByText, getAllByText, queryByText } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    expect(
      getByRole('row', { name: 'Slash token ******' }),
    ).toBeInTheDocument();
    expect(
      getByRole('row', { name: 'Api > Config > Visible ok' }),
    ).toBeInTheDocument();
    expect(getAllByText('******')).toHaveLength(3);
    expect(getByText('<hidden>')).toBeInTheDocument();
    expect(getByText('bob')).toBeInTheDocument();
    expect(queryByText(/secret|should-not-show/)).not.toBeInTheDocument();
  });
});
