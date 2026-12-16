/*
 * Copyright 2020 The Backstage Authors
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

import Box from '@material-ui/core/Box';
import { useTheme } from '@material-ui/core/styles';
import { useEffect, useState } from 'react';
import type {} from 'react-syntax-highlighter';
import LightAsync from 'react-syntax-highlighter/dist/esm/light-async';
import dark from 'react-syntax-highlighter/dist/esm/styles/hljs/dark';
import docco from 'react-syntax-highlighter/dist/esm/styles/hljs/docco';

import { CopyTextButton } from '../CopyTextButton';

// The six live-confirmed grammars and their highlight.js aliases, plus the
// grammars that hand their content to one of them as a sub-language: shell
// and dockerfile (bash), mojolicious (perl), pgsql (bash and perl) and http
// (auto-detected body). When highlight.js is updated, add any other grammar
// that embeds a guarded one. Each grammar is one string with its aliases, so
// the names do not become literal types that reorder unions in other
// packages' API reports.
const REDOS_LANGUAGES = new Set(
  [
    'bash sh zsh',
    'livescript ls',
    'scilab sci',
    'stan stanfuncs',
    'csharp cs c#',
    'perl pl pm',
    'shell console',
    'dockerfile docker',
    'mojolicious',
    'pgsql postgres postgresql',
    'http https',
  ].flatMap(grammar => grammar.split(' ')),
);
const MAX_HIGHLIGHT_LENGTH = 4096;

// The subset of the LightAsync statics used here. They are not part of the
// published react-syntax-highlighter types.
type AsyncHighlighterStatics = {
  isRegistered?: (language: string) => boolean;
  isSupportedLanguage?: (language: string) => boolean;
  loadLanguage?: (language: string) => Promise<void>;
  preload?: () => Promise<void>;
};

const asyncHighlighter = LightAsync as unknown as AsyncHighlighterStatics;

// Until a language is registered, react-syntax-highlighter falls back to
// highlight.js auto-detection, which runs every registered grammar, including
// the guarded ones.
function isLanguageRegistered(language: string): boolean {
  try {
    return asyncHighlighter.isRegistered?.(language) ?? false;
  } catch {
    return false;
  }
}

// The statics are not part of the published types. If a future version renames
// them, long snippets are displayed without highlighting instead of reaching
// the auto-detection fallback.
function hasAsyncStatics(): boolean {
  return (
    typeof asyncHighlighter.isRegistered === 'function' &&
    typeof asyncHighlighter.isSupportedLanguage === 'function' &&
    typeof asyncHighlighter.loadLanguage === 'function' &&
    typeof asyncHighlighter.preload === 'function'
  );
}

// Languages without a loader, such as `text`, are rendered as plain text by
// react-syntax-highlighter and never reach the auto-detection fallback. When
// that cannot be determined, assume that the language has one.
function hasLanguageLoader(language: string): boolean {
  if (!hasAsyncStatics()) {
    return true;
  }
  try {
    return asyncHighlighter.isSupportedLanguage?.(language) ?? true;
  } catch {
    return true;
  }
}

// Loads the highlight.js core and the grammar of the language, the same way
// LightAsync does when it renders.
async function loadLanguage(language: string): Promise<void> {
  await asyncHighlighter.preload?.();
  if (!isLanguageRegistered(language)) {
    await asyncHighlighter.loadLanguage?.(language);
  }
}

/**
 * Properties for {@link CodeSnippet}
 *
 * @public
 */
export interface CodeSnippetProps {
  /**
   * Code Snippet text
   */
  text: string;
  /**
   * Language used by {@link CodeSnippetProps.text}
   */
  language: string;
  /**
   * Whether to show line number
   *
   * @remarks
   *
   * Default: false
   */
  showLineNumbers?: boolean;
  /**
   * Whether to show button to copy code snippet
   *
   * @remarks
   *
   * Default: false
   */
  showCopyCodeButton?: boolean;
  /**
   * Array of line numbers to highlight
   */
  highlightedNumbers?: number[];
  /**
   * Whether to style the `<code>` block with `white-space: pre-wrap` or `white-space: pre`
   *
   * @remarks
   *
   * Default: false (`white-space: pre`)
   */
  wrapLongLines?: boolean;
  /**
   * Custom styles applied to code
   *
   * @remarks
   *
   * Passed to {@link https://react-syntax-highlighter.github.io/react-syntax-highlighter/ | react-syntax-highlighter}
   */
  customStyle?: any;
}

/**
 * Thin wrapper on top of {@link https://react-syntax-highlighter.github.io/react-syntax-highlighter/ | react-syntax-highlighter}
 * providing consistent theming and copy code button
 *
 * @public
 */
export function CodeSnippet(props: CodeSnippetProps) {
  const {
    text,
    language,
    showLineNumbers = false,
    highlightedNumbers,
    wrapLongLines,
    customStyle,
    showCopyCodeButton = false,
  } = props;
  const theme = useTheme();
  const mode = theme.palette.type === 'dark' ? dark : docco;
  const highlightColor = theme.palette.type === 'dark' ? '#256bf3' : '#e6ffed';
  const isLong = text.length > MAX_HIGHLIGHT_LENGTH;
  const isGuardedLanguage = REDOS_LANGUAGES.has(language.toLowerCase());
  const [registeredLanguage, setRegisteredLanguage] = useState<
    string | undefined
  >(() => (isLanguageRegistered(language) ? language : undefined));
  const isRegistered =
    registeredLanguage === language || isLanguageRegistered(language);
  const waitForRegistration =
    isLong &&
    !isGuardedLanguage &&
    !isRegistered &&
    hasLanguageLoader(language);

  const canLoadGrammars = hasAsyncStatics();

  useEffect(() => {
    if (!waitForRegistration || !canLoadGrammars) {
      return undefined;
    }
    let cancelled = false;
    loadLanguage(language).then(
      () => {
        if (!cancelled && isLanguageRegistered(language)) {
          setRegisteredLanguage(language);
        }
      },
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [language, waitForRegistration, canLoadGrammars]);

  const skipHighlighting = isLong && (isGuardedLanguage || waitForRegistration);

  return (
    <Box position="relative">
      {skipHighlighting ? (
        <pre
          style={{
            ...mode.hljs,
            overflowX: 'auto',
            whiteSpace: wrapLongLines ? 'pre-wrap' : 'pre',
            ...customStyle,
          }}
        >
          <code>{text}</code>
        </pre>
      ) : (
        <LightAsync
          customStyle={customStyle}
          language={language}
          style={mode}
          showLineNumbers={showLineNumbers}
          wrapLines
          wrapLongLines={wrapLongLines}
          lineNumberStyle={{ color: theme.palette.textVerySubtle }}
          lineProps={(lineNumber: number) =>
            highlightedNumbers?.includes(lineNumber)
              ? {
                  style: {
                    backgroundColor: highlightColor,
                  },
                }
              : {}
          }
        >
          {text}
        </LightAsync>
      )}
      {showCopyCodeButton && (
        <Box position="absolute" top={0} right={0}>
          <CopyTextButton text={text} />
        </Box>
      )}
    </Box>
  );
}
