/*
 * Copyright 2021 The Backstage Authors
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

import { ReactNode, useState } from 'react';
import userEvent from '@testing-library/user-event';
import { renderInTestApp } from '@backstage/test-utils';
import { RealLogViewer } from './RealLogViewer';
// eslint-disable-next-line @backstage/no-undeclared-imports
import copyToClipboard from 'copy-to-clipboard';

// Used by useCopyToClipboard
jest.mock('copy-to-clipboard', () => ({
  __esModule: true,
  default: jest.fn(),
}));

// The <AutoSizer> inside <LogViewer> needs mocking to render in jsdom
jest.mock('react-virtualized-auto-sizer', () => ({
  __esModule: true,
  default: (props: {
    children: (size: { width: number; height: number }) => ReactNode;
  }) => <>{props.children({ width: 400, height: 200 })}</>,
}));

const testText = `Some Log Line
Derp
Foo

Foo Foo
Wat`;

describe('RealLogViewer', () => {
  it('should render text with search and filtering and copying', async () => {
    const rendered = await renderInTestApp(<RealLogViewer text={testText} />);
    expect(rendered.getByText('Derp')).toBeInTheDocument();
    expect(rendered.getByText('Foo Foo')).toBeInTheDocument();

    await userEvent.tab();
    await userEvent.keyboard('Foo');
    expect(rendered.getByText('1/3')).toBeInTheDocument();
    await userEvent.keyboard('{enter}');
    expect(rendered.getByText('2/3')).toBeInTheDocument();
    await userEvent.keyboard('{enter}');
    expect(rendered.getByText('3/3')).toBeInTheDocument();
    await userEvent.keyboard('{enter}');
    expect(rendered.getByText('1/3')).toBeInTheDocument();
    await userEvent.keyboard('{shift>}{enter}{/shift}');
    expect(rendered.getByText('3/3')).toBeInTheDocument();

    expect(rendered.getByText('Some Log Line')).toBeInTheDocument();
    await userEvent.keyboard('{meta>}{enter}{/meta}');
    expect(rendered.queryByText('Some Log Line')).not.toBeInTheDocument();
    await userEvent.keyboard('{meta>}{enter}{/meta}');
    expect(rendered.getByText('Some Log Line')).toBeInTheDocument();

    // Tab down to line #2 and click
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.click(document.activeElement!);
    await userEvent.click(rendered.getByTestId('copy-button'));

    expect(copyToClipboard).toHaveBeenCalledWith('Derp');
  });

  it('should keep the rendered rows when the parent re-renders with unchanged text', async () => {
    function Wrapper() {
      const [count, setCount] = useState(0);
      return (
        <>
          <button type="button" onClick={() => setCount(c => c + 1)}>
            re-render
          </button>
          <span data-testid="render-count">{count}</span>
          <RealLogViewer text={testText} />
        </>
      );
    }

    const rendered = await renderInTestApp(<Wrapper />);
    const textNode = rendered.getByText('Derp');
    const lineNumberNode = rendered.getByText('2');

    await userEvent.click(rendered.getByRole('button', { name: 're-render' }));
    expect(rendered.getByTestId('render-count')).toHaveTextContent('1');

    // Remounting a row would replace its DOM nodes and drop any text
    // selection the browser holds on them.
    expect(rendered.getByText('Derp')).toBe(textNode);
    expect(rendered.getByText('2')).toBe(lineNumberNode);
  });

  it.each([
    ['in the middle of a line', 'one\ntw', 'one\ntwo'],
    ['with a line break', 'one\n', 'one\ntwo\n'],
  ])(
    'should show text added to a log that ended %s',
    async (_, firstText, secondText) => {
      function Wrapper() {
        const [text, setText] = useState(firstText);
        return (
          <>
            <button type="button" onClick={() => setText(secondText)}>
              add text
            </button>
            <RealLogViewer text={text} />
          </>
        );
      }

      const rendered = await renderInTestApp(<Wrapper />);
      const firstLine = rendered.getByText('one');
      await userEvent.click(rendered.getByRole('button', { name: 'add text' }));

      expect(rendered.getByText('two')).toBeInTheDocument();
      expect(rendered.getByText('one')).toBe(firstLine);
    },
  );

  it('should render download button when showDownloadButton is true', async () => {
    const onDownloadLog = jest.fn();
    const rendered = await renderInTestApp(
      <RealLogViewer
        text={testText}
        showDownloadButton
        onDownloadLog={onDownloadLog}
      />,
    );

    const downloadButton = rendered.getByRole('button', { name: /download/i });
    expect(downloadButton).toBeInTheDocument();

    await userEvent.click(downloadButton);
    expect(onDownloadLog).toHaveBeenCalledTimes(1);
  });

  it('should render copy button and show copy confirmation', async () => {
    const onCopyLog = jest.fn();
    const rendered = await renderInTestApp(
      <RealLogViewer text={testText} onCopyLog={onCopyLog} />,
    );

    const copyButton = rendered.getByRole('button', {
      name: /copy logs to clipboard/i,
    });
    await userEvent.click(copyButton);

    expect(onCopyLog).toHaveBeenCalledTimes(1);
    expect(
      await rendered.findByText('Lines copied to clipboard'),
    ).toBeInTheDocument();
  });

  it('should not show copy confirmation when copying fails', async () => {
    const onCopyLog = jest.fn().mockRejectedValue(new Error('Copy failed'));
    const rendered = await renderInTestApp(
      <RealLogViewer text={testText} onCopyLog={onCopyLog} />,
    );

    await userEvent.click(
      rendered.getByRole('button', { name: /copy logs to clipboard/i }),
    );

    expect(onCopyLog).toHaveBeenCalledTimes(1);
    expect(
      rendered.queryByText('Lines copied to clipboard'),
    ).not.toBeInTheDocument();
  });

  it('should not render download button when showDownloadButton is false', async () => {
    const rendered = await renderInTestApp(
      <RealLogViewer text={testText} showDownloadButton={false} />,
    );

    const downloadButton = rendered.queryByRole('button', {
      name: /download/i,
    });
    expect(downloadButton).not.toBeInTheDocument();
  });

  it('should not render download button by default', async () => {
    const rendered = await renderInTestApp(<RealLogViewer text={testText} />);

    const downloadButton = rendered.queryByRole('button', {
      name: /download/i,
    });
    expect(downloadButton).not.toBeInTheDocument();
  });
});
