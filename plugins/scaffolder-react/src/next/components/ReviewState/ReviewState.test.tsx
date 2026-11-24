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
import { render } from '@testing-library/react';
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

    const { queryByRole, queryByText } = render(
      <ReviewState formState={formState} schemas={schemas} />,
    );

    // secrets are never rendered in plain text
    expect(queryByText(/s3cret|AKIA|hidden-value|pw/)).not.toBeInTheDocument();

    // each field resolves its own schema's mask, title and review options
    expect(
      queryByRole('row', { name: 'Slash token ******' }),
    ).toBeInTheDocument();
    expect(queryByRole('row', { name: 'A 1 B masked!' })).toBeInTheDocument();
    expect(queryByRole('row', { name: 'A 20 B ******' })).toBeInTheDocument();
    expect(
      queryByRole('row', { name: 'Nest > Aws Key ******' }),
    ).toBeInTheDocument();

    // show: false hides the field entirely
    expect(queryByRole('row', { name: /Gcp Secret/ })).not.toBeInTheDocument();

    // ordinary fields are unaffected
    expect(queryByRole('row', { name: 'Keep visible' })).toBeInTheDocument();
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
