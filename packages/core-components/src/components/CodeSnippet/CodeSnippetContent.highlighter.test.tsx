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

import { renderInTestApp } from '@backstage/test-utils';
import { waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorPage } from '../../layout/ErrorPage';
import { CodeSnippet } from './CodeSnippetContent';

// react-syntax-highlighter renders highlighted tokens as spans with inline
// colors, and unhighlighted snippets as a plain text node in `pre > code`.
const HIGHLIGHTED_TOKEN = 'pre code span[style*="color"]';

// These tests use the real LightAsync, so the bash grammar is actually
// registered and a long snippet would be highlighted with it if the guard did
// not apply.
describe('<CodeSnippet /> highlighting limit with the real highlighter', () => {
  it('does not highlight a long shell snippet once bash is registered', async () => {
    const short = await renderInTestApp(
      <CodeSnippet text="echo hello" language="bash" />,
    );
    await waitFor(() =>
      expect(
        short.container.querySelector(HIGHLIGHTED_TOKEN),
      ).toBeInTheDocument(),
    );
    short.unmount();

    const text = `#${' '.repeat(60000)}x`;
    const start = Date.now();
    const { container } = await renderInTestApp(
      <CodeSnippet text={text} language="shell" />,
    );

    expect(container.querySelector('pre code')?.textContent).toBe(text);
    expect(container.querySelector('pre code span')).not.toBeInTheDocument();
    expect(Date.now() - start).toBeLessThan(1000);
  });

  it('still highlights a long snippet of an unguarded language', async () => {
    const text = 'key: value\n'.repeat(500);
    const { container } = await renderInTestApp(
      <CodeSnippet text={text} language="yaml" />,
    );

    await waitFor(() =>
      expect(container.querySelector(HIGHLIGHTED_TOKEN)).toBeInTheDocument(),
    );
    expect(container.querySelector('pre')?.textContent).toBe(text);
  });

  it('keeps line numbers for a long stack trace on the error page', async () => {
    const frame =
      '    at Object.render (https://backstage.example.com/static/main.0123456789abcdef.js:1:23456)\n';
    const stack = `Error: Something broke\n${frame.repeat(80)}`;
    expect(stack.length).toBeGreaterThan(4096);

    const { container, getByText } = await renderInTestApp(
      <ErrorPage status="500" statusMessage="INTERNAL ERROR" stack={stack} />,
    );
    await userEvent.click(getByText(/Show more details/i));

    await waitFor(() =>
      expect(
        container.querySelector(
          '.linenumber.react-syntax-highlighter-line-number',
        ),
      ).toBeInTheDocument(),
    );
    expect(
      container.querySelectorAll('.react-syntax-highlighter-line-number'),
    ).toHaveLength(stack.split('\n').length);
  });
});
