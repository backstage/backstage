/*
 * Copyright 2025 The Backstage Authors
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

import { renderTestApp } from '@backstage/frontend-test-utils';
import { act, useEffect } from 'react';
import { screen } from '@testing-library/react';
import {
  AppRootElementBlueprint,
  DialogApi,
  DialogApiDialog,
  dialogApiRef,
} from '@backstage/frontend-plugin-api';
import { createDeferred } from '@backstage/types';
import userEvent from '@testing-library/user-event';

async function withDialogApi<T>(
  callback: (dialogApi: DialogApi) => Promise<T>,
) {
  const deferred = createDeferred<DialogApi>();
  await renderTestApp({
    extensions: [
      AppRootElementBlueprint.makeWithOverrides({
        name: 'derp',
        factory(originalFactory, { apis }) {
          function TestComponent() {
            useEffect(() => {
              deferred.resolve(apis.get(dialogApiRef)!);
            }, []);
            return <div />;
          }
          return originalFactory({ element: <TestComponent /> });
        },
      }),
    ],
  });
  return await callback(await deferred);
}

describe('DialogDisplay', () => {
  function AutoCloseDialog({
    dialog,
    result,
  }: {
    dialog: DialogApiDialog<string>;
    result?: string;
  }) {
    useEffect(() => {
      if (result) {
        dialog.close(result);
      }
    }, [dialog, result]);
    return <div />;
  }

  describe('open', () => {
    it('should render a dialog and return a result', async () => {
      const result = await withDialogApi(async dialogApi => {
        const dialog = await act(() => dialogApi.open<string>(<div>Test</div>));
        dialog.close('test');
        return dialog.result();
      });
      expect(result).toBe('test');
    });

    it('should render dialog content directly without wrapper chrome', async () => {
      await withDialogApi(async dialogApi => {
        await act(() =>
          dialogApi.open(<div data-testid="bare-content">Hello</div>),
        );
        expect(await screen.findByTestId('bare-content')).toBeInTheDocument();
        return undefined;
      });
    });

    it('should allow dialog to be updated', async () => {
      const result = await withDialogApi(async dialogApi => {
        const dialog = await act(() => dialogApi.open<string>(AutoCloseDialog));

        setTimeout(async () => {
          await act(async () => {
            dialog.update(props => (
              <AutoCloseDialog {...props} result="test2" />
            ));
          });
        }, 100);

        return dialog.result();
      });

      expect(result).toBe('test2');
    });

    it('preserves focus on JSX updates but isolates distinct dialogs', async () => {
      await withDialogApi(async api => {
        const first = await act(() => api.open(<input aria-label="Name" />));
        const input = screen.getByRole('textbox');
        await userEvent.type(input, 'first');
        await act(() => first.update(<input aria-label="Updated name" />));
        expect(
          screen.getByRole('textbox', { name: 'Updated name' }),
        ).toHaveFocus();
        expect(input).toHaveValue('first');
        const second = await act(() => api.open(<input aria-label="Name" />));
        expect(screen.getByRole('textbox')).toHaveValue('');
        await act(() => second.close());
        await act(() => first.close());
      });
    });

    it('should allow a stack of dialogs, rendering only the most recent', async () => {
      const result = await withDialogApi(async dialogApi => {
        const dialog1 = await act(() =>
          dialogApi.open<string>(AutoCloseDialog),
        );
        const dialog2 = await act(() =>
          dialogApi.open<string>(AutoCloseDialog),
        );
        const dialog3 = await act(() =>
          dialogApi.open<string>(AutoCloseDialog),
        );

        setTimeout(async () => {
          await act(async () => {
            dialog3.close('test3');
            dialog1.close('test1');
            dialog2.close('test2');
          });
        }, 100);

        return Promise.all([
          dialog1.result(),
          dialog2.result(),
          dialog3.result(),
        ]);
      });

      expect(result).toEqual(['test1', 'test2', 'test3']);
    });

    it('should accept a component that receives the dialog handle', async () => {
      function TestDialog({ dialog }: { dialog: DialogApiDialog<string> }) {
        return (
          <button onClick={() => dialog.close('from-component')}>Close</button>
        );
      }

      const result = await withDialogApi(async dialogApi => {
        const dialog = await act(() => dialogApi.open<string>(TestDialog));

        setTimeout(async () => {
          const button = await screen.findByRole('button', { name: 'Close' });
          await userEvent.click(button);
        }, 100);

        return dialog.result();
      });

      expect(result).toBe('from-component');
    });
  });
});
