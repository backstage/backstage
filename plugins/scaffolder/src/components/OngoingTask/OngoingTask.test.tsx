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

import { OngoingTask } from './OngoingTask';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import {
  useTaskEventStream,
  scaffolderApiRef,
} from '@backstage/plugin-scaffolder-react';
import { act, fireEvent, waitFor, within } from '@testing-library/react';
import {
  PermissionApi,
  permissionApiRef,
} from '@backstage/plugin-permission-react';
import { rootRouteRef } from '../../routes';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { SWRConfig } from 'swr';
import { entityPresentationApiRef } from '@backstage/plugin-catalog-react';

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({ taskId: 'my-task' }),
}));

jest.mock('@backstage/plugin-scaffolder-react', () => ({
  ...jest.requireActual('@backstage/plugin-scaffolder-react'),
  useTaskEventStream: jest.fn(() => ({
    cancelled: false,
    loading: true,
    stepLogs: {},
    completed: false,
    steps: {},
    task: {
      spec: {
        steps: [],
        templateInfo: {
          entityRef: 'template:default/my-template',
          entity: { metadata: { name: 'my-template' } },
        },
      },
    },
  })),
}));

describe('OngoingTask', () => {
  const initialTaskStream = jest.mocked(useTaskEventStream)('my-task');
  const mockScaffolderApi = {
    cancelTask: jest.fn(),
    getTask: jest.fn().mockImplementation(async () => {}),
  };

  const mockEntityPresentationApi = {
    forEntity: jest.fn().mockReturnValue({
      promise: new Promise(resolve => resolve({ primaryTitle: 'My template' })),
    }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.mocked(useTaskEventStream).mockReturnValue(initialTaskStream);
  });

  const render = (permissionApi?: PermissionApi) => {
    // SWR used by the usePermission hook needs cache to be reset for each test
    return renderInTestApp(
      <SWRConfig value={{ provider: () => new Map() }}>
        <TestApiProvider
          apis={[
            [scaffolderApiRef, mockScaffolderApi],
            [permissionApiRef, permissionApi || mockApis.permission()],
            [entityPresentationApiRef, mockEntityPresentationApi],
          ]}
        >
          <OngoingTask />
        </TestApiProvider>
      </SWRConfig>,
      { mountedRoutes: { '/': rootRouteRef } },
    );
  };

  it.each(['completed', 'failed', 'cancelled'] as const)(
    'keeps controls available after %s',
    async status => {
      const stream = jest.mocked(useTaskEventStream);
      const initial = stream('my-task');
      stream.mockReturnValue({
        ...initial,
        loading: false,
        completed: status !== 'cancelled',
        cancelled: status === 'cancelled',
        error: status === 'failed' ? new Error('Failed') : undefined,
      });
      const rendered = await render();
      expect(rendered.getByTestId('cancel-button')).toBeDisabled();
      expect(rendered.getByTestId('start-over-button')).toBeEnabled();
      expect(
        await rendered.findByRole('button', { name: /Logs/ }),
      ).toBeVisible();
      stream.mockReturnValue(initial);
    },
  );

  it.each([
    ['waiting', {}, 1],
    ['waiting', { completed: true }, 0],
    ['waiting', { cancelled: true }, 0],
    ['processing', {}, 0],
  ] as const)(
    'marks only the processing step of a %s task %o as waiting',
    async (status, streamState, waitingLabels) => {
      jest.mocked(useTaskEventStream).mockReturnValue({
        ...initialTaskStream,
        ...streamState,
        loading: false,
        steps: {
          prepare: { id: 'prepare', status: 'completed' },
          approval: { id: 'approval', status: 'processing' },
        },
        task: {
          ...initialTaskStream.task!,
          status,
          spec: {
            ...initialTaskStream.task!.spec,
            steps: [
              { id: 'prepare', name: 'Prepare', action: 'debug:log' },
              { id: 'approval', name: 'Request approval', action: 'debug:log' },
            ],
          },
        },
      });

      const rendered = await render();
      const [prepare, approval] = await rendered.findAllByTestId('step-label');

      expect(prepare).not.toHaveTextContent('Waiting');
      expect(within(approval).queryAllByText('Waiting')).toHaveLength(
        waitingLabels,
      );
    },
  );

  it('keeps create permission checks on completed tasks', async () => {
    const stream = jest.mocked(useTaskEventStream);
    const initial = stream('my-task');
    stream.mockReturnValue({ ...initial, loading: false, completed: true });
    const rendered = await render(
      mockApis.permission({
        authorize: request =>
          request.permission.name === 'scaffolder.task.create'
            ? AuthorizeResult.DENY
            : AuthorizeResult.ALLOW,
      }),
    );
    expect(rendered.getByTestId('start-over-button')).toBeDisabled();
    expect(rendered.getByTestId('cancel-button')).toBeDisabled();
    stream.mockReturnValue(initial);
  });

  it('keeps retry disabled when create permission is denied after completion', async () => {
    jest.mocked(useTaskEventStream).mockReturnValue({
      ...initialTaskStream,
      loading: false,
      completed: true,
      task: {
        ...initialTaskStream.task!,
        spec: {
          ...initialTaskStream.task!.spec,
          EXPERIMENTAL_recovery: { EXPERIMENTAL_strategy: 'startOver' },
        },
      },
    });
    const rendered = await render(
      mockApis.permission({
        authorize: request =>
          request.permission.name === 'scaffolder.task.create'
            ? AuthorizeResult.DENY
            : AuthorizeResult.ALLOW,
      }),
    );
    expect(rendered.getByTestId('retry-button')).toBeDisabled();
    expect(mockScaffolderApi.cancelTask).not.toHaveBeenCalled();
  });

  it('preserves a manually hidden button bar when completion arrives', async () => {
    const stream = jest.mocked(useTaskEventStream);
    const initial = stream('my-task');
    const rendered = await render();
    fireEvent.click(rendered.getByTestId('menu-button'));
    fireEvent.click(await rendered.findByText('Hide Button Bar'));
    expect(rendered.queryByTestId('cancel-button')).not.toBeInTheDocument();
    stream.mockReturnValue({ ...initial, loading: false, completed: true });
    // Toggle logs to cause the task page to read the updated event stream.
    fireEvent.click(rendered.getByTestId('menu-button'));
    fireEvent.click(await rendered.findByText('Show Logs'));
    expect(rendered.queryByTestId('cancel-button')).not.toBeInTheDocument();
  });

  it('should render title', async () => {
    const rendered = await render();
    expect(rendered.getByText('My template')).toBeInTheDocument();
  });

  it('should trigger cancel api on "Cancel" click in context menu', async () => {
    const rendered = await render();
    const cancelOptionLabel = 'Cancel';
    const { getByTestId } = rendered;

    await act(async () => {
      fireEvent.click(getByTestId('menu-button'));
    });
    expect(getByTestId('cancel-task')).not.toHaveClass('Mui-disabled');

    await act(async () => {
      const element = getByTestId('cancel-task');
      fireEvent.click(within(element).getByText(cancelOptionLabel));
    });

    expect(mockScaffolderApi.cancelTask).toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(getByTestId('menu-button'));
    });

    await waitFor(() => {
      expect(getByTestId('cancel-task')).toHaveClass('Mui-disabled');
    });
  });

  it('should trigger cancel api on "Cancel" button click', async () => {
    const rendered = await render();
    const cancelOptionLabel = 'Cancel';

    const { getByTestId } = rendered;

    await act(async () => {
      fireEvent.click(getByTestId('menu-button'));
    });
    expect(getByTestId('cancel-button')).not.toHaveClass('Mui-disabled');

    await act(async () => {
      const element = getByTestId('cancel-button');
      fireEvent.click(within(element).getByText(cancelOptionLabel));
    });

    expect(mockScaffolderApi.cancelTask).toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(getByTestId('menu-button'));
    });

    await waitFor(() => {
      expect(getByTestId('cancel-button')).toHaveClass('Mui-disabled');
    });
  });

  it('should initially do not display logs', async () => {
    const rendered = await render();
    await expect(rendered.findByText('Show Logs')).resolves.toBeInTheDocument();
  });

  it('should toggle logs visibility', async () => {
    const rendered = await render();
    await act(async () => {
      const element = await rendered.findByText('Show Logs');
      fireEvent.click(element);
    });

    await expect(rendered.findByText('Hide Logs')).resolves.toBeInTheDocument();
  });

  it('should have cancel button be disabled when user has read permission but lacks cancel permission', async () => {
    const permissionApi = mockApis.permission({
      authorize: request => {
        if (request.permission.name === 'scaffolder.task.cancel') {
          return AuthorizeResult.DENY;
        }
        return AuthorizeResult.ALLOW;
      },
    });
    const rendered = await render(permissionApi);

    const { getByTestId } = rendered;
    expect(getByTestId('cancel-button')).toHaveClass('Mui-disabled');

    await act(async () => {
      fireEvent.click(getByTestId('menu-button'));
    });
    expect(getByTestId('cancel-task')).toHaveClass('Mui-disabled');
  });

  it('should have start over button be disabled when user has read permission but lacks create permission', async () => {
    const permissionApi = mockApis.permission({
      authorize: request => {
        if (request.permission.name === 'scaffolder.task.create') {
          return AuthorizeResult.DENY;
        }
        return AuthorizeResult.ALLOW;
      },
    });
    const rendered = await render(permissionApi);

    const { getByTestId } = rendered;
    expect(getByTestId('start-over-button')).toHaveClass('Mui-disabled');

    await act(async () => {
      fireEvent.click(getByTestId('menu-button'));
    });
    expect(getByTestId('start-over-button')).toHaveClass('Mui-disabled');
  });
});
