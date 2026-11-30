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
import LightAsync from 'react-syntax-highlighter/dist/esm/light-async';
import { CopyTextButton } from '../CopyTextButton';
import { CodeSnippet } from './CodeSnippetContent';

jest.mock('react-syntax-highlighter/dist/esm/light-async', () =>
  jest.fn(() => null),
);
jest.mock('../CopyTextButton', () => ({
  CopyTextButton: jest.fn(() => null),
}));

describe('<CodeSnippet /> highlighting limit', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not highlight long snippets but retains the full text for display and copying', async () => {
    const text = `start\n${'a'.repeat(4096)}\nend`;
    const { container } = await renderInTestApp(
      <CodeSnippet
        text={text}
        language="livescript"
        showLineNumbers
        wrapLongLines
        showCopyCodeButton
      />,
    );

    expect(LightAsync).not.toHaveBeenCalled();
    expect(container.querySelector('pre code')?.textContent).toBe(text);
    expect(container.querySelector('pre')).toHaveStyle('white-space: pre-wrap');
    expect(jest.mocked(CopyTextButton).mock.calls[0][0].text).toBe(text);
  });

  it('still highlights snippets at the length limit', async () => {
    const text = 'a'.repeat(4096);
    const { container } = await renderInTestApp(
      <CodeSnippet text={text} language="javascript" />,
    );

    expect(LightAsync).toHaveBeenCalled();
    expect(container.querySelector('pre code')).not.toBeInTheDocument();
  });
});
