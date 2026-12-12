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

import { ApiProvider } from '@backstage/core-app-api';
import { analyticsApiRef } from '@backstage/core-plugin-api';
import { mockApis, TestApiRegistry } from '@backstage/test-utils';
import { renderInTestApp } from '@backstage/frontend-test-utils';
import { scaffolderApiMock as createScaffolderApiMock } from '@backstage/plugin-scaffolder-react/testUtils';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import {
  scaffolderApiRef,
  SecretsContextProvider,
} from '@backstage/plugin-scaffolder-react';
import { TemplateWizardPage } from './TemplateWizardPage';
import { rootRouteRef } from '../../../routes';
import { ANNOTATION_EDIT_URL } from '@backstage/catalog-model';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import { ScaffolderFormDecoratorsApi } from '../../api/types';

jest.mock('react-router-dom', () => {
  return {
    ...(jest.requireActual('react-router-dom') as any),
    useParams: () => ({
      namespace: 'default',
      templateName: 'test',
    }),
  };
});
import { formDecoratorsApiRef } from '../../api/ref';

const scaffolderApiMock = createScaffolderApiMock.mock();

const scaffolderDecoratorsMock: jest.Mocked<ScaffolderFormDecoratorsApi> = {
  getFormDecorators: jest.fn().mockResolvedValue([]),
};

const catalogApi = catalogApiMock.mock();
const analyticsApi = mockApis.analytics();

const apis = TestApiRegistry.from(
  [scaffolderApiRef, scaffolderApiMock],
  [formDecoratorsApiRef, scaffolderDecoratorsMock],
  [catalogApiRef, catalogApi],
  [analyticsApiRef, analyticsApi],
);

const entityRefResponse = {
  apiVersion: 'v1',
  kind: 'service',
  metadata: {
    name: 'test',
    annotations: {
      [ANNOTATION_EDIT_URL]: 'http://localhost:3000',
      'backstage.io/time-saved': 'PT2H',
    },
  },
  spec: {
    profile: {
      displayName: 'BackUser',
    },
  },
};

describe('TemplateWizardPage', () => {
  beforeEach(() => {
    scaffolderApiMock.getTemplateParameterSchema.mockResolvedValue({
      steps: [
        {
          title: 'Step 1',
          schema: {
            properties: {
              name: {
                type: 'string',
              },
            },
          },
        },
      ],
      title: 'React JSON Schema Form Test',
    });
  });

  it('captures expected analytics events', async () => {
    scaffolderApiMock.scaffold.mockResolvedValue({ taskId: 'xyz' });
    catalogApi.getEntityByRef.mockResolvedValue(entityRefResponse);

    const { findByRole } = await renderInTestApp(
      <ApiProvider apis={apis}>
        <SecretsContextProvider>
          <TemplateWizardPage customFieldExtensions={[]} />,
        </SecretsContextProvider>
      </ApiProvider>,
      {
        mountPath: '/create/templates/:namespace/:templateName',
        initialRouteEntries: ['/create/templates/default/test'],
        mountedRoutes: {
          '/create': rootRouteRef,
        },
      },
    );

    // Fill out the name field
    fireEvent.change(await findByRole('textbox', { name: 'name' }), {
      target: { value: 'expected-name' },
    });

    // Go to the final page
    fireEvent.click(await findByRole('button', { name: 'Review' }));

    // Create the software
    fireEvent.click(await findByRole('button', { name: 'Create' }));

    // The "Next Step" button should have fired an event
    expect(analyticsApi.captureEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'click',
        subject: 'Next Step (1)',
        context: expect.objectContaining({
          entityRef: 'template:default/test',
        }),
      }),
    );

    // And the "Create" button should have fired an event
    await waitFor(() =>
      expect(analyticsApi.captureEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'create',
          subject: 'Task has been created',
          attributes: {
            templateSteps: 1,
          },
          context: expect.objectContaining({
            entityRef: 'template:default/test',
          }),
          value: 120,
        }),
      ),
    );
  });

  describe('scaffolder page context menu', () => {
    it('should render if editUrl is set to url', async () => {
      catalogApi.getEntityByRef.mockResolvedValue({
        apiVersion: 'v1',
        kind: 'service',
        metadata: {
          name: 'test',
          annotations: {
            [ANNOTATION_EDIT_URL]: 'http://localhost:3000',
          },
        },
        spec: {
          profile: {
            displayName: 'BackUser',
          },
        },
      });
      const { queryByTestId } = await renderInTestApp(
        <ApiProvider apis={apis}>
          <SecretsContextProvider>
            <TemplateWizardPage customFieldExtensions={[]} />,
          </SecretsContextProvider>
        </ApiProvider>,
        {
          mountPath: '/create/templates/:namespace/:templateName',
          initialRouteEntries: ['/create/templates/default/test'],
          mountedRoutes: {
            '/create': rootRouteRef,
          },
        },
      );
      await screen.findByRole('textbox', { name: 'name' });
      expect(queryByTestId('menu-button')).toBeInTheDocument();
    });

    it('should not render if editUrl is undefined', async () => {
      catalogApi.getEntityByRef.mockResolvedValue({
        apiVersion: 'v1',
        kind: 'service',
        metadata: {
          name: 'test',
          // annotations are not set
        },
        spec: {
          profile: {
            displayName: 'BackUser',
          },
        },
      });
      const { queryByTestId } = await renderInTestApp(
        <ApiProvider apis={apis}>
          <SecretsContextProvider>
            <TemplateWizardPage customFieldExtensions={[]} />,
          </SecretsContextProvider>
        </ApiProvider>,
        {
          mountPath: '/create/templates/:namespace/:templateName',
          initialRouteEntries: ['/create/templates/default/test'],
          mountedRoutes: {
            '/create': rootRouteRef,
          },
        },
      );
      await screen.findByRole('textbox', { name: 'name' });
      expect(queryByTestId('menu-button')).not.toBeInTheDocument();
    });
  });
});
