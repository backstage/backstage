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

import {
  render,
  screen,
  act,
  waitFor,
  fireEvent,
} from '@testing-library/react';
import { BgProvider, Box } from '@backstage/ui';
import { TestApiProvider } from '@backstage/test-utils';
import {
  alertApiRef,
  AlertApi,
  AlertMessage,
  appThemeApiRef,
  AppThemeApi,
} from '@backstage/core-plugin-api';
import { Observable } from '@backstage/types';
import ObservableImpl from 'zen-observable';
import { ToastDisplay } from './ToastDisplay';
import { ToastApiForwarder, toastApiForwarderRef } from '../../apis';

// Mock AlertApi with proper Observable implementation
class MockAlertApi implements AlertApi {
  private subscribers = new Set<
    ZenObservable.SubscriptionObserver<AlertMessage>
  >();

  post(alert: AlertMessage) {
    this.subscribers.forEach(subscriber => subscriber.next(alert));
  }

  alert$(): Observable<AlertMessage> {
    return new ObservableImpl<AlertMessage>(subscriber => {
      this.subscribers.add(subscriber);
      return () => {
        this.subscribers.delete(subscriber);
      };
    });
  }
}

// Mock AppThemeApi
const mockAppThemeApi: AppThemeApi = {
  getInstalledThemes: () => [
    {
      id: 'light',
      variant: 'light',
      title: 'Light',
      Provider: ({ children }: any) => children,
    },
    {
      id: 'dark',
      variant: 'dark',
      title: 'Dark',
      Provider: ({ children }: any) => children,
    },
  ],
  getActiveThemeId: () => 'light',
  activeThemeId$: () =>
    new ObservableImpl<string | undefined>(subscriber => {
      subscriber.next('light');
      return () => {};
    }) as Observable<string | undefined>,
  setActiveThemeId: () => {},
};

describe('ToastDisplay', () => {
  let toastApi: ToastApiForwarder;
  let alertApi: MockAlertApi;

  beforeEach(() => {
    toastApi = new ToastApiForwarder();
    alertApi = new MockAlertApi();
  });

  const renderToastDisplay = () => {
    return render(
      <TestApiProvider
        apis={[
          [alertApiRef, alertApi],
          [toastApiForwarderRef, toastApi],
          [appThemeApiRef, mockAppThemeApi],
        ]}
      >
        <ToastDisplay />
      </TestApiProvider>,
    );
  };

  describe('ToastApi integration', () => {
    it('should display a toast when posted via ToastApi', async () => {
      renderToastDisplay();

      await act(async () => {
        toastApi.post({
          title: 'Test Toast Title',
          status: 'success',
        });
      });

      await expect(
        screen.findByText('Test Toast Title'),
      ).resolves.toBeInTheDocument();
    });

    it('resets the surrounding background for toast content', async () => {
      render(
        <TestApiProvider
          apis={[
            [alertApiRef, alertApi],
            [toastApiForwarderRef, toastApi],
            [appThemeApiRef, mockAppThemeApi],
          ]}
        >
          <BgProvider bg="danger">
            <ToastDisplay />
          </BgProvider>
        </TestApiProvider>,
      );

      await act(async () => {
        toastApi.post({ title: <Box bg="neutral">Toast surface</Box> });
      });

      expect(await screen.findByText('Toast surface')).toHaveAttribute(
        'data-bg',
        'neutral-1',
      );
    });

    it('should display toast with description', async () => {
      renderToastDisplay();

      await act(async () => {
        toastApi.post({
          title: 'Title',
          description: 'This is a description',
          status: 'info',
        });
      });

      await expect(screen.findByText('Title')).resolves.toBeInTheDocument();
      await expect(
        screen.findByText('This is a description'),
      ).resolves.toBeInTheDocument();
    });

    it('should display toast with links', async () => {
      renderToastDisplay();

      await act(async () => {
        toastApi.post({
          title: 'Toast with link',
          links: [{ label: 'Click here', href: '/test' }],
        });
      });

      const link = await screen.findByText('Click here');
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute('href', '/test');
    });

    it('should display multiple toasts', async () => {
      renderToastDisplay();

      await act(async () => {
        toastApi.post({ title: 'Toast 1', status: 'success' });
        toastApi.post({ title: 'Toast 2', status: 'warning' });
        toastApi.post({ title: 'Toast 3', status: 'danger' });
      });

      await expect(screen.findByText('Toast 1')).resolves.toBeInTheDocument();
      await expect(screen.findByText('Toast 2')).resolves.toBeInTheDocument();
      await expect(screen.findByText('Toast 3')).resolves.toBeInTheDocument();
    });

    it('should allow programmatic dismiss via close()', async () => {
      renderToastDisplay();

      let closeToast: () => void;

      await act(async () => {
        const result = toastApi.post({
          title: 'Dismissable Toast',
          status: 'info',
        });
        closeToast = result.close;
      });

      await expect(
        screen.findByText('Dismissable Toast'),
      ).resolves.toBeInTheDocument();

      await act(async () => {
        closeToast!();
        // Wait for animation
        await new Promise(resolve => setTimeout(resolve, 600));
      });

      await waitFor(() => {
        expect(screen.queryByText('Dismissable Toast')).not.toBeInTheDocument();
      });
    });

    it('should not replay dismissed toasts when ToastDisplay remounts', async () => {
      const { unmount } = renderToastDisplay();

      await act(async () => {
        toastApi.post({
          title: 'Dismissed Toast',
          status: 'info',
        });
      });

      await expect(
        screen.findByText('Dismissed Toast'),
      ).resolves.toBeInTheDocument();

      // Dismiss via close button
      await act(async () => {
        fireEvent.click(screen.getByRole('button'));
        // Wait for animation
        await new Promise(resolve => setTimeout(resolve, 600));
      });

      await waitFor(() => {
        expect(screen.queryByText('Dismissed Toast')).not.toBeInTheDocument();
      });

      // Unmount and remount ToastDisplay (e.g. on theme switch)
      unmount();
      renderToastDisplay();

      // Ensure the dismissed toast does not reappear
      expect(screen.queryByText('Dismissed Toast')).not.toBeInTheDocument();
    });

    it('should retain non-dismissed toasts on remount while excluding dismissed ones', async () => {
      const { unmount } = renderToastDisplay();

      await act(async () => {
        toastApi.post({ title: 'Toast Keep', status: 'success' });
        toastApi.post({ title: 'Toast Remove', status: 'info' });
      });

      await expect(
        screen.findByText('Toast Keep'),
      ).resolves.toBeInTheDocument();
      await expect(
        screen.findByText('Toast Remove'),
      ).resolves.toBeInTheDocument();

      // Find close button for 'Toast Remove'
      const toastRemoveElement = screen.getByText('Toast Remove');
      const toastContainer = toastRemoveElement.closest('[data-status]');
      const closeButton = toastContainer?.querySelector('button');
      expect(closeButton).toBeTruthy();

      await act(async () => {
        fireEvent.click(closeButton!);
        await new Promise(resolve => setTimeout(resolve, 600));
      });

      await waitFor(() => {
        expect(screen.queryByText('Toast Remove')).not.toBeInTheDocument();
      });
      expect(screen.getByText('Toast Keep')).toBeInTheDocument();

      // Unmount and remount ToastDisplay
      unmount();
      renderToastDisplay();

      // Toast Keep should be replayed, Toast Remove should not
      await expect(
        screen.findByText('Toast Keep'),
      ).resolves.toBeInTheDocument();
      expect(screen.queryByText('Toast Remove')).not.toBeInTheDocument();
    });
  });

  describe('AlertApi integration (legacy)', () => {
    it('should display alert as toast when posted via AlertApi', async () => {
      renderToastDisplay();

      await act(async () => {
        alertApi.post({
          message: 'Legacy Alert Message',
          severity: 'success',
        });
      });

      await expect(
        screen.findByText('Legacy Alert Message'),
      ).resolves.toBeInTheDocument();
    });

    it('should map alert error severity to danger status', async () => {
      renderToastDisplay();

      await act(async () => {
        alertApi.post({
          message: 'Error Alert',
          severity: 'error',
        });
      });

      const toast = await screen.findByText('Error Alert');
      expect(toast.closest('[data-status]')).toHaveAttribute(
        'data-status',
        'danger',
      );
    });

    it('should default to success status when no severity', async () => {
      renderToastDisplay();

      await act(async () => {
        alertApi.post({
          message: 'No Severity Alert',
        });
      });

      const toast = await screen.findByText('No Severity Alert');
      expect(toast.closest('[data-status]')).toHaveAttribute(
        'data-status',
        'success',
      );
    });
  });

  describe('concurrent usage', () => {
    it('should handle both ToastApi and AlertApi messages', async () => {
      renderToastDisplay();

      await act(async () => {
        toastApi.post({ title: 'New Toast', status: 'success' });
        alertApi.post({ message: 'Legacy Alert', severity: 'warning' });
      });

      await expect(screen.findByText('New Toast')).resolves.toBeInTheDocument();
      await expect(
        screen.findByText('Legacy Alert'),
      ).resolves.toBeInTheDocument();
    });
  });
});
