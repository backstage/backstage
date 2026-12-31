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
let mockResize: (height: number) => void;
jest.mock('react-virtualized-auto-sizer', () => ({
  __esModule: true,
  default: function MockAutoSizer(props: {
    children: (size: { width: number; height: number }) => ReactNode;
  }) {
    const [height, setHeight] = useState(300);
    mockResize = setHeight;
    return <>{props.children({ width: 400, height })}</>;
  },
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

  // jsdom always reports 0 for these. The list sets the heights as styles.
  function mockScrollSizes() {
    const getHeight = (element?: Element | null) =>
      parseFloat((element as HTMLElement | undefined)?.style.height || '0');
    jest
      .spyOn(HTMLElement.prototype, 'clientHeight', 'get')
      .mockImplementation(function clientHeight(this: HTMLElement) {
        return getHeight(this);
      });
    jest
      .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
      .mockImplementation(function scrollHeight(this: HTMLElement) {
        return getHeight(this.firstElementChild);
      });
  }

  // The scrolling element of the viewer that shows the line
  function getLog(lineText: string) {
    return screen.getByText(lineText).closest<HTMLElement>('[data-selected]')!
      .parentElement!.parentElement!;
  }

  function resizeTo(height: number) {
    act(() => mockResize(height));
    act(() => resize.forEach(callback => callback()));
  }

  function scrollBy(log: HTMLElement, distance: number) {
    fireEvent.wheel(log);
    fireEvent.scroll(log, { target: { scrollTop: log.scrollTop + distance } });
  }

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
    render(<LogViewer lineLinks text={text} />);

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
    render(<LogViewer lineLinks text={text} />);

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
    await user.click(screen.getByRole('button', { name: '2' }));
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

  it('follows new lines only when the log is scrolled to the end', async () => {
    mockScrollSizes();
    const user = userEvent.setup();
    const lines = Array.from({ length: 100 }, (_, i) => `Line ${i + 1}.`);
    const { rerender } = render(<LogViewer text={lines.join('\n')} />);
    const append = () => {
      lines.push(`Line ${lines.length + 1}.`);
      rerender(<LogViewer text={lines.join('\n')} />);
    };
    const log = getLog('Line 100.');
    const getEnd = () => lines.length * 20 - (300 - 48);

    append();
    expect(log.scrollTop).toBe(getEnd());

    // Stays in place, also when it was only scrolled up a little
    for (const distance of [-1000, -10]) {
      fireEvent.scroll(log, { target: { scrollTop: getEnd() } });
      scrollBy(log, distance);
      const { scrollTop } = log;
      append();
      append();
      expect(log.scrollTop).toBe(scrollTop);
      // Clicking doesn't start following either
      fireEvent.pointerDown(log);
      append();
      expect(log.scrollTop).toBe(scrollTop);
    }

    // Scrolling sideways doesn't start following again
    fireEvent.scroll(log, { target: { scrollTop: getEnd() } });
    scrollBy(log, -10);
    const { scrollTop: nearEnd } = log;
    fireEvent.scroll(log, { target: { scrollLeft: 100 } });
    append();
    expect(log.scrollTop).toBe(nearEnd);

    // The browser can also scroll by itself, such as when finding text
    fireEvent.scroll(log, { target: { scrollTop: getEnd() } });
    append();
    fireEvent.scroll(log);
    fireEvent.scroll(log, { target: { scrollTop: 500 } });
    append();
    expect(log.scrollTop).toBe(500);

    // Follows again when it's scrolled down close to the end
    scrollBy(log, getEnd() - log.scrollTop - 30);
    append();
    expect(log.scrollTop).toBe(getEnd());

    // New lines don't bring back a search result that was scrolled away from
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'e 50.');
    const resultTop = log.scrollTop;
    expect(resultTop).toBeLessThan(1000);
    append();
    expect(log.scrollTop).toBe(resultTop);
    scrollBy(log, 200);
    append();
    expect(log.scrollTop).toBe(resultTop + 200);
    await user.clear(screen.getByRole('searchbox', { name: 'Search' }));
    expect(log.scrollTop).toBe(resultTop + 200);

    // The current result stays the same when new lines match the search
    await user.type(
      screen.getByRole('searchbox', { name: 'Search' }),
      'line{Shift>}{Enter}{/Shift}',
    );
    const count = lines.length;
    expect(screen.getByText(`${count}/${count}`)).toBeInTheDocument();
    await user.clear(screen.getByRole('searchbox', { name: 'Search' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'e 9');
    const matches = () => lines.filter(line => line.includes('e 9')).length;
    expect(screen.getByText(`${matches()}/${matches()}`)).toBeInTheDocument();
    scrollBy(log, -500);
    const { scrollTop: awayFromResult } = log;
    const matchCount = matches();
    lines.push('Line 9 again');
    rerender(<LogViewer text={lines.join('\n')} />);
    expect(
      screen.getByText(`${matchCount}/${matchCount + 1}`),
    ).toBeInTheDocument();
    expect(log.scrollTop).toBe(awayFromResult);

    // Starts at the end of another log
    const other = Array.from({ length: 80 }, (_, i) => `Other ${i + 1}.`);
    rerender(<LogViewer text={other.join('\n')} />);
    expect(log.scrollTop).toBe(80 * 20 - (300 - 48));
  });

  it('keeps the position when the size or the filter changes', async () => {
    mockScrollSizes();
    const user = userEvent.setup();
    const lines = Array.from({ length: 100 }, (_, i) => `Line ${i + 1}.`);
    const { rerender } = render(<LogViewer text={lines.join('\n')} />);
    const log = getLog('Line 100.');
    const getEnd = (height: number) => lines.length * 20 - (height - 48);

    resizeTo(200);
    expect(log.scrollTop).toBe(getEnd(200));
    // Also after a click, which doesn't scroll
    fireEvent.pointerDown(log);
    resizeTo(150);
    expect(log.scrollTop).toBe(getEnd(150));

    scrollBy(log, -500);
    const { scrollTop } = log;
    resizeTo(300);
    expect(log.scrollTop).toBe(scrollTop);

    // The only matching line fits, which moves the log to the start
    const input = screen.getByRole('searchbox', { name: 'Search' });
    await user.click(
      screen.getByRole('button', { name: 'Only show matching lines' }),
    );
    await user.type(input, 'Line 50.');
    fireEvent.scroll(log, { target: { scrollTop: 0 } });
    await user.clear(input);
    expect(log.scrollTop).toBe(scrollTop);
    lines.push('Line 101.');
    rerender(<LogViewer text={lines.join('\n')} />);
    expect(log.scrollTop).toBe(scrollTop);

    // Still follows the log if it did before filtering
    scrollBy(log, getEnd(300) - log.scrollTop);
    await user.type(input, 'Line 50.');
    fireEvent.scroll(log, { target: { scrollTop: 0 } });
    await user.clear(input);
    expect(log.scrollTop).toBe(getEnd(300));
  });

  it('shows the whole last line when a horizontal scrollbar appears', () => {
    mockScrollSizes();
    const lines = Array.from({ length: 200 }, (_, i) => `Line ${i + 1}.`);
    const { rerender } = render(<LogViewer text={lines.join('\n')} />);
    const log = getLog('Line 200.');
    const { clientHeight } = log;

    // The lines at the end are wider than the ones rendered before scrolling
    jest.spyOn(log, 'clientHeight', 'get').mockReturnValue(clientHeight - 15);
    jest.spyOn(log, 'scrollWidth', 'get').mockReturnValue(1000);
    jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(15);
    fireEvent.scroll(log);
    act(() => resize.forEach(callback => callback()));
    expect(log.scrollTop).toBe(200 * 20 - clientHeight + 15);

    // Moving up to the end of a shorter log isn't the user scrolling up, also
    // when the scrollbar appears after that
    const scrollWidth = jest.spyOn(log, 'scrollWidth', 'get');
    scrollWidth.mockReturnValue(0);
    const shorter = lines.slice(50).map(line => `Other ${line}`);
    rerender(<LogViewer text={shorter.join('\n')} />);
    scrollWidth.mockReturnValue(1000);
    fireEvent.scroll(log);
    act(() => resize.forEach(callback => callback()));
    expect(log.scrollTop).toBe(150 * 20 - clientHeight + 15);
    shorter.push('Added.');
    rerender(<LogViewer text={shorter.join('\n')} />);
    expect(log.scrollTop).toBe(151 * 20 - clientHeight + 15);
  });

  it('leaves the address alone without lineLinks', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#lines-2');
    render(<LogViewer text={text} />);
    expect(
      screen.queryByRole('button', { name: 'Copy selected lines' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '1' })).not.toBeInTheDocument();

    const line = screen.getByRole('button', { name: '1' });
    await user.click(line);
    expect(line).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', { name: 'Copy selected lines' }),
    ).toBeInTheDocument();
    expect(window.location.hash).toBe('#lines-2');
    await user.click(line);
    expect(line).toHaveAttribute('aria-pressed', 'false');
    expect(window.location.hash).toBe('#lines-2');
  });

  it('only removes its own lines from the address', async () => {
    const user = userEvent.setup();
    render(
      <>
        <LogViewer lineLinks text={text} />
        <LogViewer lineLinks text={text} />
      </>,
    );
    const [first, second] = screen.getAllByRole('link', { name: '1' });
    const [, otherLine] = screen.getAllByRole('link', { name: '3' });
    await user.click(first);
    await user.click(otherLine);
    expect(window.location.hash).toBe('#lines-3');
    await user.click(first);
    expect(second).not.toHaveAttribute('aria-current');
    expect(window.location.hash).toBe('#lines-3');
    await user.click(otherLine);
    expect(window.location.hash).toBe('');
  });

  it('scrolls to the lines from the address', () => {
    mockScrollSizes();
    window.history.replaceState(null, '', '/#lines-50-52');
    const lines = Array.from({ length: 200 }, (_, i) => `Line ${i + 1}`);
    const { rerender } = render(
      <LogViewer lineLinks text={lines.join('\n')} />,
    );
    expect(screen.getByText('Line 50')).toBeInTheDocument();
    expect(screen.queryByText('Line 200')).not.toBeInTheDocument();

    lines.push('Line 201');
    rerender(<LogViewer lineLinks text={lines.join('\n')} />);
    expect(screen.getByText('Line 50')).toBeInTheDocument();

    // The browser can also scroll by itself, such as when finding text
    fireEvent.scroll(getLog('Line 50'));
    fireEvent.scroll(getLog('Line 50'), { target: { scrollTop: 900 } });
    lines.push('Line');
    rerender(<LogViewer lineLinks text={lines.join('\n')} />);
    expect(getLog('Line 50').scrollTop).toBe(900);
    lines.pop();

    // Stays in place after the user has scrolled, until they reach the end
    const log = getLog('Line 50');
    scrollBy(log, 40);
    lines.push('Line 202');
    rerender(<LogViewer lineLinks text={lines.join('\n')} />);
    expect(screen.getByText('Line 50')).toBeInTheDocument();
    scrollBy(log, 202 * 20);
    lines.push('Line 203');
    rerender(<LogViewer lineLinks text={lines.join('\n')} />);
    expect(screen.getByText('Line 203')).toBeInTheDocument();
    expect(screen.queryByText('Line 50')).not.toBeInTheDocument();
  });

  it('scrolls back to the only search result', async () => {
    const user = userEvent.setup();
    const lines = Array.from({ length: 200 }, (_, i) => `Line ${i + 1}.`);
    render(<LogViewer text={lines.join('\n')} />);
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), '100.');
    const isShown = () =>
      screen.queryByRole('button', { name: '100' }) !== null;
    expect(isShown()).toBe(true);

    const log = screen
      .getByRole('button', { name: '100' })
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
      <LogViewer lineLinks text={lines.join('\n')} textWrap="wrap" />,
    );
    expect(screen.getByText('Line 15')).toBeInTheDocument();

    offsetHeight.mockReturnValue(60);
    const newLines = Array.from({ length: 10 }, (_, i) => `New ${i + 1}`);
    rerender(
      <LogViewer lineLinks text={newLines.join('\n')} textWrap="wrap" />,
    );
    expect(screen.getByText('New 10')).toBeInTheDocument();
  });

  it('selects the lines from the address', () => {
    window.history.replaceState(null, '', '/#lines-2');
    render(<LogViewer lineLinks text={text} />);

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
    render(<LogViewer text={text} customActions={<button>Download</button>} />);
    expect(screen.getByRole('button', { name: 'Download' })).toBeVisible();

    // Lines that are filtered out are copied too
    await user.type(screen.getByRole('searchbox'), 'derp');
    await user.click(
      screen.getByRole('button', { name: 'Only show matching lines' }),
    );
    const copy = screen.getByRole('button', {
      name: 'Copy logs to clipboard',
    });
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

    mockScrollSizes();
    scrollBy(log, -500);
    const before = log.scrollTop;
    height = 60;
    act(() => resize.forEach(callback => callback()));
    expect(log.scrollTop).toBe(before);

    // An empty line does not keep the height of an earlier log
    height = 0;
    rerender(<LogViewer text={text} textWrap="wrap" />);
    expect(line()).toHaveStyle({ height: '20px' });
  });
});
