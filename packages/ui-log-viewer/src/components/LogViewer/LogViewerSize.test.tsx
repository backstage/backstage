/*
 * Copyright 2027 The Backstage Authors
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

import { act, render, screen } from '@testing-library/react';
import { LogViewer } from './LogViewer';

const getLog = () =>
  screen.getByText('Foo').closest<HTMLElement>('[data-selected]')!
    .parentElement!.parentElement!;

function mockSize(height: number, width: number) {
  jest
    .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
    .mockReturnValue(height);
  jest
    .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
    .mockReturnValue(width);
}

describe('LogViewer size', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    Reflect.deleteProperty(window, 'ResizeObserver');
  });

  it('shows the log where there is no layout or ResizeObserver', () => {
    expect(window.ResizeObserver).toBeUndefined();
    render(<LogViewer text={'Foo\nBar'} />);

    expect(screen.getByText('Foo')).toBeInTheDocument();
    expect(screen.getByText('Bar')).toBeInTheDocument();
  });

  it('ignores the scale of a dialog that is opening', () => {
    mockSize(500, 1000);
    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ height: 400, width: 800 } as DOMRect);
    render(<LogViewer text="Foo" />);

    expect(getLog()).toHaveStyle({ height: '500px', width: '1000px' });
  });

  it('follows the size of its container, and keeps it while hidden', () => {
    const observed = new Map<Element, () => void>();
    window.ResizeObserver = jest.fn((callback: () => void) => {
      let target: Element;
      return {
        observe: (element: Element) => {
          target = element;
          observed.set(element, callback);
        },
        disconnect: () => observed.delete(target),
      };
    }) as unknown as typeof ResizeObserver;
    mockSize(500, 1000);
    const { unmount } = render(<LogViewer text="Foo" />);
    const container = getLog().parentElement!;
    const resize = (height: number, width: number) => {
      mockSize(height, width);
      act(() => observed.get(container)!());
    };

    resize(300, 600);
    expect(getLog()).toHaveStyle({ height: '300px', width: '600px' });
    resize(0, 0);
    expect(getLog()).toHaveStyle({ height: '300px', width: '600px' });

    unmount();
    expect(observed.has(container)).toBe(false);
  });
});
