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
import { RepoUrlPicker } from './RepoUrlPicker';
import { Form, Stepper } from '@backstage/plugin-scaffolder-react/alpha';
import validator from '@rjsf/validator-ajv8';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import {
  scmIntegrationsApiRef,
  ScmIntegrationsApi,
  scmAuthApiRef,
  ScmAuthApi,
} from '@backstage/integration-react';

import {
  SecretsContextProvider,
  scaffolderApiRef,
  ScaffolderApi,
  useTemplateSecrets,
  ScaffolderRJSFField,
  ScaffolderRJSFFormProps as FormProps,
  TemplateParameterSchema,
} from '@backstage/plugin-scaffolder-react';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ComponentType, PropsWithChildren, ReactNode } from 'react';

describe('RepoUrlPicker', () => {
  const mockScaffolderApi: Partial<ScaffolderApi> = {
    getIntegrationsList: async () => ({
      integrations: [
        { host: 'github.com', type: 'github', title: 'github.com' },
        { host: 'dev.azure.com', type: 'azure', title: 'dev.azure.com' },
        {
          host: 'server.bitbucket.org',
          type: 'bitbucketServer',
          title: 'server.bitbucket.org',
        },
        {
          host: 'gitlab.example.com',
          type: 'gitlab',
          title: 'gitlab.example.com',
        },
      ],
    }),
  };

  const mockIntegrationsApi: Partial<ScmIntegrationsApi> = {
    byHost: () => ({ type: 'github' }),
  };

  const mockIntegrationsApiAzure: Partial<ScmIntegrationsApi> = {
    byHost: () => ({ type: 'azure' }),
  };

  let mockScmAuthApi: Partial<ScmAuthApi>;

  beforeEach(() => {
    mockScmAuthApi = {
      getCredentials: jest.fn().mockResolvedValue({ token: 'abc123' }),
    };
  });

  describe('happy path rendering', () => {
    it('should render the repo url picker with minimal props', async () => {
      const onSubmit = jest.fn();
      const { getAllByRole, getByRole } = await renderInTestApp(
        <TestApiProvider
          apis={[
            [scmIntegrationsApiRef, mockIntegrationsApi],
            [scmAuthApiRef, {}],
            [scaffolderApiRef, mockScaffolderApi],
          ]}
        >
          <SecretsContextProvider>
            <Form
              validator={validator}
              schema={{ type: 'string' }}
              uiSchema={{ 'ui:field': 'RepoUrlPicker' }}
              fields={{
                RepoUrlPicker: RepoUrlPicker as ScaffolderRJSFField<string>,
              }}
              onSubmit={onSubmit}
            />
          </SecretsContextProvider>
        </TestApiProvider>,
      );

      const [ownerInput, repoInput] = getAllByRole('textbox');
      const submitButton = getByRole('button');

      act(() => {
        ownerInput.focus();
        fireEvent.change(ownerInput, { target: { value: 'backstage' } });
        ownerInput.blur();

        repoInput.focus();
        fireEvent.change(repoInput, { target: { value: 'repo123' } });
        repoInput.blur();
      });

      fireEvent.click(submitButton);

      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          formData: 'github.com?owner=backstage&repo=repo123',
        }),
        expect.anything(),
      );
    });

    it('should disable the picker when ui:disabled', async () => {
      const onSubmit = jest.fn();
      const { getAllByRole } = await renderInTestApp(
        <TestApiProvider
          apis={[
            [scmIntegrationsApiRef, mockIntegrationsApi],
            [scmAuthApiRef, {}],
            [scaffolderApiRef, mockScaffolderApi],
          ]}
        >
          <SecretsContextProvider>
            <Form
              validator={validator}
              schema={{ type: 'string' }}
              uiSchema={{ 'ui:field': 'RepoUrlPicker', 'ui:disabled': true }}
              fields={{
                RepoUrlPicker: RepoUrlPicker as ScaffolderRJSFField<string>,
              }}
              onSubmit={onSubmit}
            />
          </SecretsContextProvider>
        </TestApiProvider>,
      );

      const [ownerInput, repoInput] = getAllByRole('textbox');

      expect(ownerInput).toBeDisabled();
      expect(repoInput).toBeDisabled();
    });

    it('should render properly with allowedHosts', async () => {
      const { getByRole } = await renderInTestApp(
        <TestApiProvider
          apis={[
            [scmIntegrationsApiRef, mockIntegrationsApiAzure],
            [scmAuthApiRef, {}],
            [scaffolderApiRef, mockScaffolderApi],
          ]}
        >
          <SecretsContextProvider>
            <Form
              validator={validator}
              schema={{ type: 'string' }}
              uiSchema={{
                'ui:field': 'RepoUrlPicker',
                'ui:options': { allowedHosts: ['dev.azure.com'] },
              }}
              fields={{
                RepoUrlPicker: RepoUrlPicker as ScaffolderRJSFField<string>,
              }}
            />
          </SecretsContextProvider>
        </TestApiProvider>,
      );

      expect(
        getByRole('option', { name: 'dev.azure.com' }),
      ).toBeInTheDocument();
    });

    it('should render properly with allowedProject', async () => {
      const { getByRole } = await renderInTestApp(
        <TestApiProvider
          apis={[
            [scmIntegrationsApiRef, mockIntegrationsApiAzure],
            [scmAuthApiRef, {}],
            [scaffolderApiRef, mockScaffolderApi],
          ]}
        >
          <SecretsContextProvider>
            <Form
              validator={validator}
              schema={{ type: 'string' }}
              uiSchema={{
                'ui:field': 'RepoUrlPicker',
                'ui:options': {
                  allowedHosts: ['dev.azure.com'],
                  allowedProjects: ['Backstage'],
                },
              }}
              fields={{
                RepoUrlPicker: RepoUrlPicker as ScaffolderRJSFField<string>,
              }}
            />
          </SecretsContextProvider>
        </TestApiProvider>,
      );

      expect(getByRole('option', { name: 'Backstage' })).toBeInTheDocument();
    });

    it('should render properly with title and description', async () => {
      const { getByText } = await renderInTestApp(
        <TestApiProvider
          apis={[
            [scmIntegrationsApiRef, mockIntegrationsApi],
            [scmAuthApiRef, {}],
            [scaffolderApiRef, mockScaffolderApi],
          ]}
        >
          <SecretsContextProvider>
            <Form
              validator={validator}
              schema={{
                type: 'string',
                title: 'test title',
                description: 'test description',
              }}
              uiSchema={{
                'ui:field': 'RepoUrlPicker',
              }}
              fields={{
                RepoUrlPicker: RepoUrlPicker as ScaffolderRJSFField<string>,
              }}
            />
          </SecretsContextProvider>
        </TestApiProvider>,
      );

      expect(getByText('test title')).toBeInTheDocument();
      expect(getByText('test description')).toBeInTheDocument();
    });

    it.each([
      { type: 'bitbucketCloud', host: 'bitbucket.org', hasWorkspaces: true },
      {
        type: 'bitbucketServer',
        host: 'bitbucket.mycompany.com',
        hasWorkspaces: false,
      },
    ])(
      'should render BitbucketRepoPicker when host resolves to $type',
      async ({ type, host, hasWorkspaces }) => {
        const mockIntegrationsApiBitbucket: Partial<ScmIntegrationsApi> = {
          byHost: () => ({ type }),
        };

        const { findByText, queryByText } = await renderInTestApp(
          <TestApiProvider
            apis={[
              [scmIntegrationsApiRef, mockIntegrationsApiBitbucket],
              [scmAuthApiRef, {}],
              [scaffolderApiRef, mockScaffolderApi],
            ]}
          >
            <SecretsContextProvider>
              <Form
                validator={validator}
                schema={{ type: 'string' }}
                uiSchema={{ 'ui:field': 'RepoUrlPicker' }}
                fields={{
                  RepoUrlPicker: RepoUrlPicker as ScaffolderRJSFField<string>,
                }}
                formData={host}
              />
            </SecretsContextProvider>
          </TestApiProvider>,
        );

        expect(await findByText('Projects')).toBeInTheDocument();
        expect(!!queryByText('Workspaces')).toBe(hasWorkspaces);
      },
    );
  });

  describe('requestUserCredentials', () => {
    it('should call the scmAuthApi with the correct params', async () => {
      const secretsKey = 'testKey';

      const SecretsComponent = () => {
        const { secrets } = useTemplateSecrets();
        const secret = secrets[secretsKey];
        return secret ? <div>{secret}</div> : null;
      };
      const { getByText } = await renderInTestApp(
        <TestApiProvider
          apis={[
            [scmIntegrationsApiRef, mockIntegrationsApi],
            [scmAuthApiRef, mockScmAuthApi],
            [scaffolderApiRef, mockScaffolderApi],
          ]}
        >
          <SecretsContextProvider>
            <Form
              validator={validator}
              schema={{ type: 'string' }}
              uiSchema={{
                'ui:field': 'RepoUrlPicker',
                'ui:options': {
                  requestUserCredentials: {
                    secretsKey,
                    additionalScopes: { github: ['workflow'] },
                  },
                },
              }}
              fields={{
                RepoUrlPicker: RepoUrlPicker as ScaffolderRJSFField<string>,
              }}
            />
            <SecretsComponent />
          </SecretsContextProvider>
        </TestApiProvider>,
      );

      await act(async () => {
        // need to wait for the debounce to finish
        await new Promise(resolve => setTimeout(resolve, 600));
      });

      expect(mockScmAuthApi.getCredentials).toHaveBeenCalledWith({
        url: 'https://github.com',
        additionalScope: {
          repoWrite: true,
          customScopes: {
            github: ['workflow'],
          },
        },
      });

      expect(getByText('abc123')).toBeInTheDocument();
    });
    it('should call the scmAuthApi with the correct params if workspace is nested', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [scmIntegrationsApiRef, mockIntegrationsApi],
            [scmAuthApiRef, mockScmAuthApi],
            [scaffolderApiRef, mockScaffolderApi],
          ]}
        >
          <SecretsContextProvider>
            <Form
              validator={validator}
              schema={{ type: 'string' }}
              uiSchema={{
                'ui:field': 'RepoUrlPicker',
                'ui:options': {
                  allowedHosts: ['gitlab.example.com'],
                  requestUserCredentials: {
                    secretsKey: 'testKey',
                  },
                },
              }}
              fields={{
                RepoUrlPicker: RepoUrlPicker as ScaffolderRJSFField<string>,
              }}
            />
          </SecretsContextProvider>
        </TestApiProvider>,
      );

      await act(async () => {
        // need to wait for the debounce to finish
        await new Promise(resolve => setTimeout(resolve, 600));
      });

      expect(mockScmAuthApi.getCredentials).toHaveBeenCalledWith({
        url: 'https://gitlab.example.com',
        additionalScope: {
          repoWrite: true,
        },
      });
    });

    it('should call the scmAuthApi with the new host when the host is changed', async () => {
      const secretsKey = 'testKey';

      const SecretsComponent = () => {
        const { secrets } = useTemplateSecrets();
        const secret = secrets[secretsKey];
        return secret ? <div>{secret}</div> : null;
      };
      const allowedHosts = ['github.com', 'gitlab.example.com'];

      (mockScmAuthApi.getCredentials as jest.Mock).mockImplementation(
        ({ url }) => {
          let token = '';
          if (url === `https://${allowedHosts[0]}`) {
            token = 'abc123';
          } else if (url === `https://${allowedHosts[1]}`) {
            token = 'def456';
          }
          return Promise.resolve({ token });
        },
      );
      const secondHost = allowedHosts[1];

      const { getAllByRole, getByText } = await renderInTestApp(
        <TestApiProvider
          apis={[
            [scmIntegrationsApiRef, mockIntegrationsApi],
            [scmAuthApiRef, mockScmAuthApi],
            [scaffolderApiRef, mockScaffolderApi],
          ]}
        >
          <SecretsContextProvider>
            <Form
              validator={validator}
              schema={{ type: 'string' }}
              uiSchema={{
                'ui:field': 'RepoUrlPicker',
                'ui:options': {
                  allowedHosts,
                  requestUserCredentials: {
                    secretsKey,
                  },
                },
              }}
              fields={{
                RepoUrlPicker: RepoUrlPicker as ScaffolderRJSFField<string>,
              }}
            />
            <SecretsComponent />
          </SecretsContextProvider>
        </TestApiProvider>,
      );

      await act(async () => {
        // need to wait for the debounce to finish to fetch credentials for the first selected host
        await new Promise(resolve => setTimeout(resolve, 600));
      });
      expect(getByText('abc123')).toBeInTheDocument();

      await act(async () => {
        // Select the second host
        const hostInput = getAllByRole('combobox')[0];
        await userEvent.selectOptions(hostInput, secondHost);

        // need to wait for the debounce to finish
        await new Promise(resolve => setTimeout(resolve, 600));
      });
      expect(getByText('def456')).toBeInTheDocument();
      expect(mockScmAuthApi.getCredentials).toHaveBeenCalledWith({
        url: `https://${secondHost}`,
        additionalScope: {
          repoWrite: true,
        },
      });
    });
  });

  describe('RepoUrlPicker description', () => {
    const description = {
      fromSchema: 'RepoUrlPicker description from schema',
      fromUiSchema: 'RepoUrlPicker description from uiSchema',
    } as { fromSchema: string; fromUiSchema: string };

    let Wrapper: ComponentType<PropsWithChildren<{}>>;

    beforeEach(() => {
      Wrapper = ({ children }: { children?: ReactNode }) => {
        return (
          <TestApiProvider
            apis={[
              [scmIntegrationsApiRef, mockIntegrationsApi],
              [scmAuthApiRef, {}],
              [scaffolderApiRef, mockScaffolderApi],
            ]}
          >
            <SecretsContextProvider>{children}</SecretsContextProvider>
          </TestApiProvider>
        );
      };
    });
    it('omits description', async () => {
      const props = {
        validator,
        schema: { type: 'string' },
        uiSchema: { 'ui:field': 'RepoUrlPicker' },
        fields: {
          RepoUrlPicker: RepoUrlPicker as ScaffolderRJSFField<string>,
        },
        formContext: {
          formData: {},
        },
      } as unknown as FormProps<any>;

      const { container } = await renderInTestApp(
        <Wrapper>
          <Form {...props} />
        </Wrapper>,
      );
      expect(
        container.getElementsByClassName('MuiTypography-body1'),
      ).toHaveLength(0);
    });

    it('presents schema description', async () => {
      const props = {
        validator,
        schema: { type: 'string', description: description.fromSchema },
        uiSchema: {
          'ui:field': 'RepoUrlPicker',
        },
        fields: {
          RepoUrlPicker: RepoUrlPicker as ScaffolderRJSFField<string>,
        },
        formContext: {
          formData: {},
        },
      } as unknown as FormProps<any>;

      const { container, getByText, queryByText } = await renderInTestApp(
        <Wrapper>
          <Form {...props} />
        </Wrapper>,
      );
      expect(
        container.getElementsByClassName('MuiTypography-body1'),
      ).toHaveLength(1);
      expect(getByText(description.fromSchema)).toBeInTheDocument();
      expect(queryByText(description.fromUiSchema)).toBe(null);
    });

    it('presents uiSchema description', async () => {
      const props = {
        validator,
        schema: { type: 'string', description: description.fromSchema },
        uiSchema: {
          'ui:field': 'RepoUrlPicker',
          'ui:description': description.fromUiSchema,
        },
        fields: {
          RepoUrlPicker: RepoUrlPicker as ScaffolderRJSFField<string>,
        },
        formContext: {
          formData: {},
        },
      } as unknown as FormProps<any>;

      const { container, getByText, queryByText } = await renderInTestApp(
        <Wrapper>
          <Form {...props} />
        </Wrapper>,
      );
      expect(
        container.getElementsByClassName('MuiTypography-body1'),
      ).toHaveLength(1);
      expect(queryByText(description.fromSchema)).toBe(null);
      expect(getByText(description.fromUiSchema)).toBeInTheDocument();
    });
  });

  describe('with Stepper and ui:backstage.default', () => {
    const docsExampleManifest: TemplateParameterSchema = {
      title: 'Derived Repo URL',
      steps: [
        {
          title: 'Source',
          schema: {
            properties: {
              sourceUrl: {
                title: 'Source URL',
                type: 'string',
              },
            },
          },
        },
        {
          title: 'Destination',
          schema: {
            properties: {
              repoUrl: {
                title: 'Repository Location',
                type: 'string',
                'ui:field': 'RepoUrlPicker',
                'ui:options': {
                  allowedOwners: ['example-org'],
                },
                'ui:backstage': {
                  default:
                    "github.com?owner=example-org&repo=${{ parameters.sourceUrl.split('/') | last }}",
                },
              },
            },
          },
        },
      ],
    };

    const renderStepper = async (
      manifest: TemplateParameterSchema,
      onCreate = jest.fn(),
    ) => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [scmIntegrationsApiRef, mockIntegrationsApi],
            [scmAuthApiRef, mockScmAuthApi],
            [scaffolderApiRef, mockScaffolderApi],
          ]}
        >
          <SecretsContextProvider>
            <Stepper
              manifest={manifest}
              extensions={[
                {
                  name: 'RepoUrlPicker',
                  component: RepoUrlPicker,
                },
              ]}
              onCreate={onCreate}
            />
          </SecretsContextProvider>
        </TestApiProvider>,
      );
      return { onCreate };
    };

    it('derives and updates the repo name across steps in the docs example', async () => {
      await renderStepper(docsExampleManifest);

      await act(async () => {
        fireEvent.change(screen.getByRole('textbox', { name: 'Source URL' }), {
          target: { value: 'https://github.com/acme/service-one' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      });

      await waitFor(() => {
        expect(screen.getByLabelText(/Repository/i)).toHaveValue('service-one');
      });

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Back' }));
      });
      await act(async () => {
        fireEvent.change(screen.getByRole('textbox', { name: 'Source URL' }), {
          target: { value: 'https://github.com/acme/service-two' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      });

      await waitFor(() => {
        expect(screen.getByLabelText(/Repository/i)).toHaveValue('service-two');
      });
    });

    it('still applies the derived default when the source field was empty on first visit', async () => {
      await renderStepper(docsExampleManifest);

      // Visit the destination step while sourceUrl is still empty so RepoUrlPicker
      // auto-populates host and allowedOwners on mount.
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      });

      await waitFor(() => {
        expect(screen.getByLabelText(/Repository/i)).toHaveValue('');
      });

      // Go back, fill sourceUrl, and return: derived default should still populate.
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Back' }));
      });
      await act(async () => {
        fireEvent.change(screen.getByRole('textbox', { name: 'Source URL' }), {
          target: { value: 'https://github.com/acme/late-service' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      });

      await waitFor(() => {
        expect(screen.getByLabelText(/Repository/i)).toHaveValue(
          'late-service',
        );
      });
    });

    it('preserves user edits made in RepoUrlPicker when the source field changes later', async () => {
      const { onCreate } = await renderStepper(docsExampleManifest);

      await act(async () => {
        fireEvent.change(screen.getByRole('textbox', { name: 'Source URL' }), {
          target: { value: 'https://github.com/acme/service-one' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      });

      const repoInput = await waitFor(() =>
        screen.getByLabelText(/Repository/i),
      );
      expect(repoInput).toHaveValue('service-one');

      await act(async () => {
        repoInput.focus();
        fireEvent.change(repoInput, { target: { value: 'custom-repo' } });
        repoInput.blur();
      });

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Back' }));
      });
      await act(async () => {
        fireEvent.change(screen.getByRole('textbox', { name: 'Source URL' }), {
          target: { value: 'https://github.com/acme/service-two' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      });

      await waitFor(() => {
        expect(screen.getByLabelText(/Repository/i)).toHaveValue('custom-repo');
      });

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      });
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Create' }));
      });

      expect(onCreate).toHaveBeenCalledWith({
        sourceUrl: 'https://github.com/acme/service-two',
        repoUrl: 'github.com?owner=example-org&repo=custom-repo',
      });
    });

    it('updates RepoUrlPicker live when the source field is in the same step until edited', async () => {
      const sameStepManifest: TemplateParameterSchema = {
        title: 'Same-Step Repo URL',
        steps: [
          {
            title: 'Details',
            schema: {
              properties: {
                sourceUrl: {
                  title: 'Source URL',
                  type: 'string',
                },
                repoUrl: {
                  title: 'Repository Location',
                  type: 'string',
                  'ui:field': 'RepoUrlPicker',
                  'ui:options': {
                    allowedOwners: ['example-org'],
                  },
                  'ui:backstage': {
                    default:
                      "github.com?owner=example-org&repo=${{ parameters.sourceUrl.split('/') | last }}",
                  },
                },
              },
            },
          },
        ],
      };

      const { onCreate } = await renderStepper(sameStepManifest);

      const repoInput = await waitFor(() =>
        screen.getByLabelText(/Repository/i),
      );
      expect(repoInput).toHaveValue('');

      await act(async () => {
        fireEvent.change(screen.getByRole('textbox', { name: 'Source URL' }), {
          target: { value: 'https://github.com/acme/same-step-one' },
        });
      });
      await waitFor(() => {
        expect(screen.getByLabelText(/Repository/i)).toHaveValue(
          'same-step-one',
        );
      });

      await act(async () => {
        fireEvent.change(screen.getByRole('textbox', { name: 'Source URL' }), {
          target: { value: 'https://github.com/acme/same-step-two' },
        });
      });
      await waitFor(() => {
        expect(screen.getByLabelText(/Repository/i)).toHaveValue(
          'same-step-two',
        );
      });

      // Manually edit the repository input; subsequent sourceUrl edits must not overwrite it.
      await act(async () => {
        const input = screen.getByLabelText(/Repository/i);
        input.focus();
        fireEvent.change(input, { target: { value: 'manual-override' } });
        input.blur();
      });
      await act(async () => {
        fireEvent.change(screen.getByRole('textbox', { name: 'Source URL' }), {
          target: { value: 'https://github.com/acme/same-step-three' },
        });
      });

      expect(screen.getByLabelText(/Repository/i)).toHaveValue(
        'manual-override',
      );

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      });
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Create' }));
      });

      expect(onCreate).toHaveBeenCalledWith({
        sourceUrl: 'https://github.com/acme/same-step-three',
        repoUrl: 'github.com?owner=example-org&repo=manual-override',
      });
    });
  });
});
