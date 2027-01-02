/*
 * Copyright 2026 The Backstage Authors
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

import { createRef } from 'react';
import { ResponseError } from '@backstage/errors';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ErrorPanel } from './ErrorPanel';

describe('ErrorPanel', () => {
  const execCommand = jest.fn();
  const originalExecCommand = document.execCommand;
  const writeText = jest.fn();
  const clipboard = window.navigator.clipboard;

  beforeEach(() => {
    document.execCommand = execCommand.mockReset();
    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
  });

  afterAll(() => {
    document.execCommand = originalExecCommand;
    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: clipboard,
    });
  });

  it('toggles details, keeps caller actions and handles clipboard failures', async () => {
    const error = new TypeError('Connection lost');
    delete error.stack;
    const retry = jest.fn();
    const ref = createRef<HTMLDivElement>();
    render(
      <ErrorPanel
        ref={ref}
        className="custom"
        style={{ maxWidth: 480 }}
        error={error}
      >
        <button onClick={retry}>Retry</button>
      </ErrorPanel>,
    );
    expect(ref.current).toHaveClass(
      'bui-Accordion',
      'bui-ErrorPanel',
      'custom',
    );
    expect(ref.current).toHaveStyle({ maxWidth: '480px' });
    const trigger = screen.getByRole('button', { name: error.message });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('alert')).toHaveTextContent(error.message);
    fireEvent.click(trigger);
    expect(screen.getByText(error.name)).toBeVisible();
    expect(screen.queryByText('Stack trace')).not.toBeInTheDocument();
    writeText.mockRejectedValueOnce(new Error('Denied'));
    const copy = screen.getByRole('button', { name: 'Copy message' });
    fireEvent.click(copy);
    expect(await screen.findByText('Copy failed')).toBeVisible();
    fireEvent.click(copy);
    expect(await screen.findByText('Copied')).toBeVisible();
    expect(writeText).toHaveBeenCalledWith(error.message);
    expect(execCommand).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledTimes(1);
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('makes only overflowing diagnostics keyboard accessible', () => {
    const panel = (message: string) => (
      <ErrorPanel title="Failed" error={new Error(message)} defaultExpanded />
    );
    const { rerender } = render(panel('Offline'));
    const message = screen.getByText('Offline');
    expect(message).not.toHaveAttribute('tabindex');

    // jsdom does not measure rendered text.
    Object.defineProperty(message, 'scrollHeight', { value: 500 });
    rerender(panel('Offline\n'.repeat(30)));
    const region = screen.getByRole('group', { name: 'Message' });
    expect(region).toHaveAttribute('tabindex', '0');
    region.focus();
    expect(region).toHaveFocus();
    expect(screen.getByText('Error', { selector: 'pre' })).not.toHaveAttribute(
      'tabindex',
    );
  });

  it('reports the fallback result when the Clipboard API is unavailable', async () => {
    Object.defineProperty(window.navigator, 'clipboard', { value: undefined });
    let selected: string | undefined;
    execCommand
      .mockImplementationOnce(() => {
        const field = document.activeElement as HTMLTextAreaElement;
        selected = field.value.slice(field.selectionStart, field.selectionEnd);
        return true;
      })
      .mockImplementationOnce(() => {
        throw new Error('Denied');
      });
    const error = new Error('Offline');
    render(<ErrorPanel error={error} defaultExpanded />);
    const copy = screen.getByRole('button', { name: 'Copy message' });
    copy.focus();
    const selection = document.getSelection()!;
    selection.selectAllChildren(
      screen.getByText('Offline', { selector: 'pre' }),
    );
    fireEvent.click(copy);
    expect(await screen.findByText('Copied')).toBeVisible();
    expect(execCommand).toHaveBeenCalledWith('copy');
    expect(selected).toBe(error.message);
    expect(copy).toHaveFocus();
    expect(selection.toString()).toBe(error.message);
    fireEvent.click(copy);
    expect(await screen.findByText('Copy failed')).toBeVisible();
    expect(copy).toHaveFocus();
    expect(selection.toString()).toBe(error.message);
    expect(document.querySelector('textarea')).toBeNull();
  });

  it('still shows a server error when optional diagnostics are malformed', async () => {
    const body = {
      error: { name: 'Error', message: 'Unavailable', stack: {} },
      request: { method: 'GET', url: {} },
      response: { statusCode: 500 },
    };
    const error = await ResponseError.fromResponse(
      new Response(JSON.stringify(body), {
        status: 500,
        statusText: 'Internal Server Error',
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    Object.assign(error.body, { circular: error.body });
    render(<ErrorPanel error={error} defaultExpanded />);
    expect(screen.getByText('Unavailable')).toBeVisible();
    expect(screen.queryByText('Request')).not.toBeInTheDocument();
    expect(screen.queryByText('Full error as JSON')).not.toBeInTheDocument();
    expect(screen.queryByText('Stack trace')).not.toBeInTheDocument();
  });

  it.each([
    { name: {}, message: 'Unavailable' },
    { name: 'ServerError', message: { detail: 'Unavailable' } },
  ])(
    'falls back to the response error and keeps Retry available for %j',
    async cause => {
      const body = {
        error: cause,
        response: { statusCode: 503 },
      };
      const error = await ResponseError.fromResponse(
        new Response(JSON.stringify(body), {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'application/json' },
        }),
      );
      render(
        <ErrorPanel
          error={error}
          title="Could not load component"
          defaultExpanded
        >
          <button>Retry</button>
        </ErrorPanel>,
      );
      expect(screen.getByText(error.name)).toBeVisible();
      expect(screen.getByText(error.message)).toBeVisible();
      expect(screen.getByRole('button', { name: 'Retry' })).toBeVisible();
    },
  );

  it('shows server diagnostics and copies the request and original JSON', async () => {
    const body = {
      error: {
        name: 'NotFoundError',
        message: 'Missing\\ncomponent',
        stack: 'NotFoundError\\n  at getEntity',
      },
      request: { method: 'GET', url: '/entities/example' },
      response: { statusCode: 404 },
    };
    const error = await ResponseError.fromResponse(
      new Response(JSON.stringify(body), {
        status: 404,
        statusText: 'Not Found',
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    render(
      <ErrorPanel
        error={error}
        title="Could not load component"
        defaultExpanded
      />,
    );
    expect(
      screen.getByRole('heading', { name: 'Could not load component' }),
    ).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Could not load component',
    );
    expect(screen.getByText('404: NotFoundError')).toBeVisible();
    expect(screen.getByText('Missing component').textContent).toBe(
      'Missing\ncomponent',
    );
    expect(screen.getByText('NotFoundError at getEntity').textContent).toBe(
      'NotFoundError\n  at getEntity',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Copy request' }));
    expect(await screen.findByText('Copied')).toBeVisible();
    expect(writeText).toHaveBeenCalledWith('GET /entities/example');
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: 'Copy full error as json' }),
      );
    });
    expect(writeText).toHaveBeenCalledWith(JSON.stringify(body, undefined, 2));
  });
});
