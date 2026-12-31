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

import { type ReactNode, useState } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LogViewer } from './LogViewer';

// jsdom has no layout, so the available size has to be given
jest.mock('react-virtualized-auto-sizer', () => ({
  __esModule: true,
  default: (props: {
    children: (size: { width: number; height: number }) => ReactNode;
  }) => <>{props.children({ width: 400, height: 300 })}</>,
}));

const mockCopyToClipboard = jest.fn();
jest.mock('copy-to-clipboard', () => ({
  __esModule: true,
  default: (value: string) => mockCopyToClipboard(value),
}));

const text = `Some Log Line
Derp
Foo

Foo Foo
\x1b[31mWat\x1b[39m see https://backstage.io and README.md or HTTPS://example.com`;

// jsdom has no ResizeObserver
const resize = new Set<() => void>();
const originalResizeObserver = window.ResizeObserver;

describe('LogViewer', () => {
  beforeAll(() => {
    window.ResizeObserver = class {
      constructor(private readonly callback: () => void) {}
      observe() {
        resize.add(this.callback);
      }
      unobserve() {}
      disconnect() {
        resize.delete(this.callback);
      }
    } as unknown as typeof ResizeObserver;
  });

  afterAll(() => {
    window.ResizeObserver = originalResizeObserver;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    window.history.replaceState(null, '', '/');
  });

  it('searches and filters the log with the keyboard', async () => {
    const user = userEvent.setup();
    render(<LogViewer text={text} />);

    expect(screen.getByText('Wat')).toBeInTheDocument();
    await user.click(screen.getByRole('searchbox', { name: 'Search' }));
    await user.keyboard('foo');
    expect(screen.getByText('1/3')).toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(screen.getByText('2/3')).toBeInTheDocument();
    await user.keyboard('{Shift>}{Enter}{Enter}{/Shift}');
    expect(screen.getByText('3/3')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next result' }));
    expect(screen.getByText('1/3')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous result' }));
    expect(screen.getByText('3/3')).toBeInTheDocument();

    const filter = screen.getByRole('button', {
      name: 'Only show matching lines',
    });
    await user.keyboard('{Tab}');
    await user.click(filter);
    expect(filter).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('Derp')).not.toBeInTheDocument();
    expect(screen.getAllByText('Foo')).toHaveLength(3);
    await user.click(filter);
    expect(screen.getByText('Derp')).toBeInTheDocument();
  });

  it('selects lines, copies them as written and links to them', async () => {
    const user = userEvent.setup();
    const writeText = jest
      .spyOn(window.navigator.clipboard, 'writeText')
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('denied'));
    render(<LogViewer text={text} />);

    await user.click(screen.getByRole('link', { name: '1' }));
    await user.keyboard('{Shift>}');
    await user.click(screen.getByRole('link', { name: '2' }));
    await user.keyboard('{/Shift}');
    expect(window.location.hash).toBe('#lines-1-2');
    expect(screen.getByRole('link', { name: '2' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByRole('link', { name: '3' })).not.toHaveAttribute(
      'aria-current',
    );

    await user.click(
      screen.getByRole('button', { name: 'Copy selected lines' }),
    );
    expect(writeText).toHaveBeenCalledWith('Some Log Line\nDerp');
    expect(await screen.findByText('Copied to clipboard')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Copy selected lines' }),
    );
    expect(
      await screen.findByText('Could not copy to clipboard'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: '1' }));
    await user.click(screen.getByRole('link', { name: '1' }));
    expect(window.location.hash).toBe('');
  });

  it('joins two selections when the line between them is added', async () => {
    const user = userEvent.setup();
    render(<LogViewer text={text} />);

    await user.click(screen.getByRole('link', { name: '2' }));
    await user.keyboard('{Control>}');
    await user.click(screen.getByRole('link', { name: '4' }));
    await user.keyboard('{/Control}');
    expect(window.location.hash).toBe('#lines-2,4');
    await user.keyboard('{Shift>}');
    await user.click(screen.getByRole('link', { name: '3' }));
    await user.keyboard('{/Shift}');
    expect(window.location.hash).toBe('#lines-2-4');
  });

  it('copies without the clipboard API and confirms every copy', async () => {
    const user = userEvent.setup();
    const clipboard = jest
      .spyOn(window.navigator, 'clipboard', 'get')
      .mockReturnValue(undefined as unknown as Clipboard);
    render(<LogViewer text={text} />);
    await user.click(screen.getByRole('link', { name: '2' }));
    const copy = screen.getByRole('button', { name: 'Copy selected lines' });

    mockCopyToClipboard.mockReturnValue(true);
    await user.click(copy);
    expect(mockCopyToClipboard).toHaveBeenCalledWith('Derp');
    const first = await screen.findByText('Copied to clipboard');
    await user.click(copy);
    expect(await screen.findByText('Copied to clipboard')).not.toBe(first);

    mockCopyToClipboard.mockReturnValue(false);
    await user.click(copy);
    expect(
      await screen.findByText('Could not copy to clipboard'),
    ).toBeInTheDocument();
    expect(clipboard).toHaveBeenCalled();
  });

  it('scrolls to the lines from the address', () => {
    window.history.replaceState(null, '', '/#lines-50-52');
    const lines = Array.from({ length: 200 }, (_, i) => `Line ${i + 1}`);
    const { rerender } = render(<LogViewer text={lines.join('\n')} />);
    expect(screen.getByText('Line 50')).toBeInTheDocument();
    expect(screen.queryByText('Line 200')).not.toBeInTheDocument();

    lines.push('Line 201');
    rerender(<LogViewer text={lines.join('\n')} />);
    expect(screen.getByText('Line 50')).toBeInTheDocument();

    // Follows the end of the log again after the user has scrolled
    fireEvent.wheel(screen.getByText('Line 50'));
    expect(screen.getByText('Line 50')).toBeInTheDocument();
    lines.push('Line 202');
    rerender(<LogViewer text={lines.join('\n')} />);
    expect(screen.getByText('Line 202')).toBeInTheDocument();
    expect(screen.queryByText('Line 50')).not.toBeInTheDocument();
  });

  it('scrolls back to the only search result', async () => {
    const user = userEvent.setup();
    const lines = Array.from({ length: 200 }, (_, i) => `Line ${i + 1}.`);
    render(<LogViewer text={lines.join('\n')} />);
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), '100.');
    const isShown = () => screen.queryByRole('link', { name: '100' }) !== null;
    expect(isShown()).toBe(true);

    const log = screen
      .getByRole('link', { name: '100' })
      .closest('[data-selected]')!.parentElement!.parentElement!;
    fireEvent.wheel(log);
    fireEvent.scroll(log, { target: { scrollTop: 0 } });
    expect(isShown()).toBe(false);

    await user.keyboard('{Enter}');
    expect(screen.getByText('1/1')).toBeInTheDocument();
    expect(isShown()).toBe(true);
    // Line 100 is at 1980px and is centered in the 252px high list
    expect(log.scrollTop).toBe(1980 - (252 - 20) / 2);

    // The first line is not cut off when the result is close to the top
    await user.clear(screen.getByRole('searchbox', { name: 'Search' }));
    await user.keyboard('Line 2.');
    expect(log.scrollTop).toBe(0);

    // Does not scroll past the end when the result is close to it
    await user.clear(screen.getByRole('searchbox', { name: 'Search' }));
    await user.keyboard('Line 198.');
    expect(log.scrollTop).toBe(200 * 20 - 252);
  });

  it('can replace a wrapped log with a shorter one', () => {
    window.history.replaceState(null, '', '/#lines-15');
    const offsetHeight = jest
      .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
      .mockReturnValue(40);
    const lines = Array.from({ length: 20 }, (_, i) => `Line ${i + 1}`);
    const { rerender } = render(
      <LogViewer text={lines.join('\n')} textWrap="wrap" />,
    );
    expect(screen.getByText('Line 15')).toBeInTheDocument();

    offsetHeight.mockReturnValue(60);
    const newLines = Array.from({ length: 10 }, (_, i) => `New ${i + 1}`);
    rerender(<LogViewer text={newLines.join('\n')} textWrap="wrap" />);
    expect(screen.getByText('New 10')).toBeInTheDocument();
  });

  it('selects the lines from the address', () => {
    window.history.replaceState(null, '', '/#lines-2');
    render(<LogViewer text={text} />);

    expect(
      screen.getByRole('button', { name: 'Copy selected lines' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Derp').closest('[data-selected]')).toHaveAttribute(
      'data-selected',
      'true',
    );
  });

  it('shows colors and links', () => {
    render(<LogViewer text={text} />);

    expect(screen.getByText('Wat')).toHaveAttribute('data-foreground', 'red');
    const link = screen.getByRole('link', { name: 'https://backstage.io' });
    expect(link).toHaveAttribute('href', 'https://backstage.io');
    expect(link).toHaveAttribute('target', '_blank');
    expect(
      screen.queryByRole('link', { name: 'README.md' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'HTTPS://example.com' }),
    ).toBeInTheDocument();
  });

  it('copies the whole log, and shows custom actions', async () => {
    const user = userEvent.setup();
    const writeText = jest
      .spyOn(window.navigator.clipboard, 'writeText')
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('denied'));
    render(
      <LogViewer
        text={text}
        labels={{ copyLog: 'Kopiera' }}
        customActions={<button>Download</button>}
      />,
    );
    expect(screen.getByRole('button', { name: 'Download' })).toBeVisible();

    // Lines that are filtered out are copied too
    await user.type(screen.getByRole('searchbox'), 'derp');
    await user.click(
      screen.getByRole('button', { name: 'Only show matching lines' }),
    );
    const copy = screen.getByRole('button', { name: 'Kopiera' });
    await user.click(copy);
    expect(writeText).toHaveBeenCalledWith(
      'Some Log Line\nDerp\nFoo\n\nFoo Foo\nWat see https://backstage.io and README.md or HTTPS://example.com',
    );
    expect(await screen.findByText('Copied to clipboard')).toBeInTheDocument();
    await user.click(copy);
    expect(
      await screen.findByText('Could not copy to clipboard'),
    ).toBeInTheDocument();
  });

  it('keeps the rendered lines when the parent renders again', async () => {
    const user = userEvent.setup();
    const Parent = () => {
      const [count, setCount] = useState(0);
      return (
        <>
          <button onClick={() => setCount(c => c + 1)}>Render {count}</button>
          <LogViewer text={text} />
        </>
      );
    };
    render(<Parent />);
    const line = screen.getByText('Derp');

    await user.click(screen.getByRole('button', { name: 'Render 0' }));

    // New elements would drop the text that the user has selected
    expect(
      within(screen.getByRole('button', { name: 'Render 1' })).getByText(
        'Render 1',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Derp')).toBe(line);
  });

  it('shows text that is added to the last line', () => {
    const { rerender } = render(<LogViewer text={'one\ntw'} />);
    rerender(<LogViewer text={'one\ntwo'} />);
    expect(screen.getByText('two')).toBeInTheDocument();
    rerender(<LogViewer text={'one\ntwo\n'} />);
    rerender(<LogViewer text={'one\ntwo\nthree'} />);
    expect(screen.getByText('three')).toBeInTheDocument();
  });

  it('keeps counting after stepping without results', async () => {
    const user = userEvent.setup();
    render(<LogViewer text={text} />);
    const input = screen.getByRole('searchbox', { name: 'Search' });

    await user.type(input, 'missing');
    expect(screen.getByText('0/0')).toBeInTheDocument();
    await user.keyboard('{Shift>}{Enter}{/Shift}');
    await user.clear(input);
    await user.type(input, 'foo');
    expect(screen.getByText('1/3')).toBeInTheDocument();
  });

  it('gives wrapped lines the height that they need', async () => {
    const user = userEvent.setup();
    let height = 40;
    jest
      .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
      .mockImplementation(() => height);

    const { rerender } = render(<LogViewer text={text} textWrap="wrap" />);
    const line = () => screen.getByText('Derp').closest('[data-selected]');
    expect(line()).toHaveStyle({ top: '40px', height: '40px' });

    height = 60;
    act(() => resize.forEach(callback => callback()));
    expect(line()).toHaveStyle({ top: '60px', height: '60px' });

    rerender(<LogViewer text={text} />);
    expect(line()).toHaveStyle({ top: '20px', height: '20px' });

    rerender(<LogViewer text={text} textWrap="wrap" />);
    await user.click(
      screen.getByRole('button', { name: 'Only show matching lines' }),
    );
    await user.type(
      screen.getByRole('searchbox', { name: 'Search' }),
      'missing',
    );
    expect(screen.getByText('0/0')).toBeInTheDocument();
    expect(screen.queryByText('Derp')).not.toBeInTheDocument();
    await user.clear(screen.getByRole('searchbox', { name: 'Search' }));

    // Stays at the end when the last lines turn out to be higher, until the
    // user scrolls
    height = 40;
    const lines = Array.from({ length: 50 }, (_, i) => `Line ${i + 1}`);
    rerender(<LogViewer text={lines.join('\n')} textWrap="wrap" />);
    const last = () =>
      screen.getByText('Line 50').closest<HTMLElement>('[data-selected]')!;
    const log = last().parentElement!.parentElement!;
    const visibleHeight = 300 - 48;
    expect(last()).toHaveStyle({ height: '40px' });
    expect(log.scrollTop).toBe(
      parseInt(last().style.top, 10) + 40 - visibleHeight,
    );

    const before = log.scrollTop;
    fireEvent.wheel(log);
    height = 60;
    act(() => resize.forEach(callback => callback()));
    expect(log.scrollTop).toBe(before);

    // An empty line does not keep the height of an earlier log
    height = 0;
    rerender(<LogViewer text={text} textWrap="wrap" />);
    expect(line()).toHaveStyle({ height: '20px' });
  });
});
