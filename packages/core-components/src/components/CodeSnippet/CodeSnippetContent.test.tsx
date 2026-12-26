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
import { createTheme, ThemeProvider } from '@material-ui/core/styles';
import LightAsync from 'react-syntax-highlighter/dist/esm/light-async';
import { CopyTextButton } from '../CopyTextButton';
import { CodeSnippet } from './CodeSnippetContent';

const registeredLanguages = new Set<string>();

// The languages react-syntax-highlighter has a loader for in these tests.
const SUPPORTED_LANGUAGES = [
  'yaml',
  'json',
  'markdown',
  'powershell',
  'r',
  'xquery',
  'javascript',
  'go',
];

jest.mock('react-syntax-highlighter/dist/esm/light-async', () =>
  Object.assign(
    jest.fn(() => null),
    {
      isRegistered: jest.fn((language: string) =>
        registeredLanguages.has(language),
      ),
      isSupportedLanguage: jest.fn(
        (language: string) =>
          registeredLanguages.has(language) ||
          SUPPORTED_LANGUAGES.includes(language),
      ),
      preload: jest.fn(() => Promise.resolve()),
      loadLanguage: jest.fn(() => Promise.resolve()),
    },
  ),
);
jest.mock('../CopyTextButton', () => ({
  CopyTextButton: jest.fn(() => null),
}));

const mockedLightAsync = LightAsync as unknown as jest.Mock & {
  isSupportedLanguage?: jest.Mock;
  loadLanguage: jest.Mock;
};

describe('<CodeSnippet /> highlighting limit', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    registeredLanguages.clear();
    [
      'yaml',
      'json',
      'markdown',
      'powershell',
      'r',
      'xquery',
      'javascript',
    ].forEach(language => registeredLanguages.add(language));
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
    expect(container.querySelector('pre')).toHaveStyle('background: #f8f8ff');
    expect(jest.mocked(CopyTextButton).mock.calls[0][0].text).toBe(text);
  });

  it('still highlights snippets at the length limit', async () => {
    const text = 'a'.repeat(4096);
    const { container } = await renderInTestApp(
      <CodeSnippet text={text} language="bash" />,
    );

    expect(LightAsync).toHaveBeenCalled();
    expect(container.querySelector('pre code')).not.toBeInTheDocument();
  });

  it('keeps highlighting long snippets outside the six guarded grammars', async () => {
    const text = 'a'.repeat(4097);
    for (const language of [
      'yaml',
      'json',
      'markdown',
      'powershell',
      'r',
      'xquery',
      'javascript',
    ]) {
      jest.clearAllMocks();
      const { container } = await renderInTestApp(
        <CodeSnippet
          text={text}
          language={language}
          showLineNumbers
          highlightedNumbers={[1]}
        />,
      );

      expect(jest.mocked(LightAsync).mock.calls[0][0]).toEqual(
        expect.objectContaining({ language, showLineNumbers: true }),
      );
      expect(container.querySelector('pre code')).not.toBeInTheDocument();
    }
  });

  it('avoids highlighting long snippets with affected language aliases', async () => {
    const text = 'a'.repeat(4097);
    for (const language of ['sh', 'sci', 'c#', 'pm']) {
      jest.clearAllMocks();
      const { container } = await renderInTestApp(
        <CodeSnippet text={text} language={language} />,
      );

      expect(LightAsync).not.toHaveBeenCalled();
      expect(container.querySelector('pre code')?.textContent).toBe(text);
    }
  });

  it('avoids highlighting long snippets of grammars that delegate to an affected one', async () => {
    const text = 'a'.repeat(4097);
    for (const language of [
      'shell',
      'console',
      'dockerfile',
      'docker',
      'mojolicious',
      'pgsql',
      'postgresql',
      'http',
      'https',
    ]) {
      jest.clearAllMocks();
      registeredLanguages.add(language);
      const { container } = await renderInTestApp(
        <CodeSnippet text={text} language={language} />,
      );

      expect(LightAsync).not.toHaveBeenCalled();
      expect(container.querySelector('pre code')?.textContent).toBe(text);
    }
  });

  it('waits for the grammar to be registered before highlighting long snippets', async () => {
    const text = 'a'.repeat(4097);
    const loading = Promise.withResolvers<void>();
    mockedLightAsync.loadLanguage.mockImplementationOnce(() => loading.promise);
    const { container } = await renderInTestApp(
      <CodeSnippet text={text} language="go" />,
    );

    expect(LightAsync).not.toHaveBeenCalled();
    expect(container.querySelector('pre code')?.textContent).toBe(text);
    expect(mockedLightAsync.loadLanguage).toHaveBeenCalledWith('go');

    registeredLanguages.add('go');
    loading.resolve();
    await waitFor(() => expect(LightAsync).toHaveBeenCalled());
    expect(jest.mocked(LightAsync).mock.calls[0][0]).toEqual(
      expect.objectContaining({ language: 'go' }),
    );
    expect(container.querySelector('pre code')).not.toBeInTheDocument();
  });

  it('highlights long snippets of languages without a loader right away', async () => {
    const text = 'a'.repeat(4097);
    for (const language of ['text', 'tsx', 'not-a-language']) {
      jest.clearAllMocks();
      const { container } = await renderInTestApp(
        <CodeSnippet text={text} language={language} showLineNumbers />,
      );

      expect(jest.mocked(LightAsync).mock.calls[0][0]).toEqual(
        expect.objectContaining({ language, showLineNumbers: true }),
      );
      expect(mockedLightAsync.loadLanguage).not.toHaveBeenCalled();
      expect(container.querySelector('pre code')).not.toBeInTheDocument();
    }
  });

  it('does not highlight long snippets when the loader statics are missing', async () => {
    const { isSupportedLanguage } = mockedLightAsync;
    mockedLightAsync.isSupportedLanguage = undefined;
    try {
      for (const language of ['go', 'not-a-language']) {
        jest.clearAllMocks();
        const text = 'a'.repeat(4097);
        const { container } = await renderInTestApp(
          <CodeSnippet text={text} language={language} />,
        );

        expect(LightAsync).not.toHaveBeenCalled();
        expect(mockedLightAsync.loadLanguage).not.toHaveBeenCalled();
        expect(container.querySelector('pre code')?.textContent).toBe(text);
      }

      jest.clearAllMocks();
      await renderInTestApp(<CodeSnippet text="short" language="go" />);
      expect(LightAsync).toHaveBeenCalled();
    } finally {
      mockedLightAsync.isSupportedLanguage = isSupportedLanguage;
    }
  });

  it('retains the dark theme for unhighlighted snippets', async () => {
    const text = 'a'.repeat(4097);
    const { container } = await renderInTestApp(
      <ThemeProvider theme={createTheme({ palette: { type: 'dark' } })}>
        <CodeSnippet text={text} language="bash" />
      </ThemeProvider>,
    );

    expect(LightAsync).not.toHaveBeenCalled();
    expect(container.querySelector('pre')).toHaveStyle('background: #444');
    expect(container.querySelector('pre')).toHaveStyle('color: #ddd');
  });
});
