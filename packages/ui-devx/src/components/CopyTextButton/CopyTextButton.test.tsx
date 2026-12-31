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
import { act, fireEvent, render, screen } from '@testing-library/react';
import copyToClipboard from 'copy-to-clipboard';
import { CopyTextButton } from './CopyTextButton';

jest.mock('copy-to-clipboard', () => jest.fn());

describe('CopyTextButton', () => {
  const writeText = jest.fn();
  const clipboard = window.navigator.clipboard;

  beforeEach(() => {
    jest.mocked(copyToClipboard).mockReset();
    writeText.mockReset();
    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: clipboard,
    });
  });

  it('announces the result and restarts the tooltip timer on each copy', async () => {
    jest.useFakeTimers();
    Object.defineProperty(window.navigator, 'clipboard', { value: undefined });
    jest.mocked(copyToClipboard).mockReturnValue(true);
    const ref = createRef<HTMLButtonElement>();
    render(<CopyTextButton ref={ref} text={'a\nb'} tooltipDelay={500} />);
    const button = screen.getByRole('button', { name: 'Copy text' });
    expect(ref.current).toBe(button);
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
    const copy = async () => {
      await act(async () => {
        fireEvent.click(button);
      });
    };
    await copy();
    expect(copyToClipboard).toHaveBeenCalledWith('a\nb');
    expect(status).toHaveTextContent('Text copied to clipboard');
    act(() => {
      jest.advanceTimersByTime(300);
    });
    await copy();
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'Text copied to clipboard',
    );
    act(() => {
      jest.advanceTimersByTime(200);
    });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(status).toBeEmptyDOMElement();
  });

  it('only reports the latest attempt and respects clipboard denial', async () => {
    let finish!: () => void;
    writeText
      .mockReturnValueOnce(
        new Promise<void>(resolve => {
          finish = resolve;
        }),
      )
      .mockRejectedValueOnce(new Error('Denied'));
    render(
      <CopyTextButton
        text="id"
        aria-label="Copy ID"
        tooltipText="ID copied"
        errorTooltipText="Could not copy ID"
      />,
    );
    const button = screen.getByRole('button', { name: 'Copy ID' });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Could not copy ID',
    );
    await act(async () => {
      finish();
    });
    expect(screen.getByRole('status')).toHaveTextContent('Could not copy ID');
    expect(copyToClipboard).not.toHaveBeenCalled();
    fireEvent.click(button);
    expect(
      await screen.findByRole('tooltip', { name: 'ID copied' }),
    ).toBeVisible();
  });

  it('discards pending feedback when the text changes', async () => {
    let finish!: () => void;
    writeText.mockReturnValueOnce(
      new Promise<void>(resolve => {
        finish = resolve;
      }),
    );
    const { rerender } = render(<CopyTextButton text="old" />);
    fireEvent.click(screen.getByRole('button'));
    rerender(<CopyTextButton text="new" />);
    await act(async () => {
      finish();
    });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('reports the fallback result when the Clipboard API is unavailable', async () => {
    Object.defineProperty(window.navigator, 'clipboard', { value: undefined });
    jest
      .mocked(copyToClipboard)
      .mockReturnValueOnce(true)
      .mockReturnValueOnce(false);
    render(<CopyTextButton text="Offline" />);
    const button = screen.getByRole('button');
    fireEvent.click(button);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Text copied to clipboard',
    );
    expect(copyToClipboard).toHaveBeenCalledWith('Offline');
    fireEvent.click(button);
    expect(
      await screen.findByRole('tooltip', { name: 'Copy failed' }),
    ).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('Copy failed');
  });
});
