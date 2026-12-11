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

const CHARACTER_MAP: Record<string, string> = {
  a: 'å',
  b: 'ƀ',
  c: 'ç',
  d: 'ð',
  e: 'é',
  f: 'ƒ',
  g: 'ĝ',
  h: 'ĥ',
  i: 'î',
  j: 'ĵ',
  k: 'ķ',
  l: 'ļ',
  m: 'ɱ',
  n: 'ñ',
  o: 'ö',
  p: 'þ',
  q: 'ǫ',
  r: 'ŕ',
  s: 'š',
  t: 'ţ',
  u: 'û',
  v: 'ṽ',
  w: 'ŵ',
  x: 'ẋ',
  y: 'ý',
  z: 'ž',
  A: 'Å',
  B: 'Ɓ',
  C: 'Ç',
  D: 'Ð',
  E: 'É',
  F: 'Ƒ',
  G: 'Ĝ',
  H: 'Ĥ',
  I: 'Î',
  J: 'Ĵ',
  K: 'Ķ',
  L: 'Ļ',
  M: 'Ṁ',
  N: 'Ñ',
  O: 'Ö',
  P: 'Þ',
  Q: 'Ǫ',
  R: 'Ŕ',
  S: 'Š',
  T: 'Ţ',
  U: 'Û',
  V: 'Ṽ',
  W: 'Ŵ',
  X: 'Ẋ',
  Y: 'Ý',
  Z: 'Ž',
};

/**
 * Parts of a message that i18next evaluates and that must be kept intact:
 * interpolation like `{{name}}` or `{{count, number}}`, and nesting like
 * `$t(otherKey)`.
 */
const PRESERVED_TOKEN_PATTERN = /(\{\{[^}]*\}\}|\$t\([^)]*\))/;

/** How much longer than the original text a pseudo-localized message is. */
const EXPANSION_FACTOR = 0.35;

const PSEUDO_REGION = 'XA';
const PSEUDO_LANGUAGE_PATTERN = new RegExp(`^([a-z]{2,3})-${PSEUDO_REGION}$`);

/**
 * Returns the pseudo-localization variant of a language, for example `de-XA`
 * for `de`, or `undefined` if the language can't have one. Languages that
 * already include a region or script, like `pt-BR`, are not supported.
 */
export function getPseudoLanguage(language: string): string | undefined {
  if (!/^[a-z]{2,3}$/.test(language)) {
    return undefined;
  }
  return `${language}-${PSEUDO_REGION}`;
}

/**
 * Returns the language that a pseudo-localization language is generated
 * from, for example `de` for `de-XA`, or `undefined` if the language is not a
 * pseudo-localization language.
 */
export function getPseudoLanguageBase(language: string): string | undefined {
  return PSEUDO_LANGUAGE_PATTERN.exec(language)?.[1];
}

/**
 * Transforms a message into a pseudo-localized version of it. Letters are
 * replaced with accented look-alikes, the text is padded to simulate the
 * length of longer languages, and the message is wrapped in brackets so that
 * truncation and concatenated messages become visible. Interpolation and
 * nesting tokens are left untouched.
 *
 * Messages that are shown in place of a missing translation are marked with
 * `⟦…⟧` instead of `[…]`.
 *
 * @example
 * ```
 * pseudoLocalize('Hello {{name}}') // => '[Ĥéļļö {{name}} ~~~]'
 * pseudoLocalize('Hello', { fallback: true }) // => '⟦Ĥéļļö ~~⟧'
 * ```
 */
export function pseudoLocalize(
  message: string,
  options?: { fallback?: boolean },
): string {
  if (!message) {
    return message;
  }

  let textLength = 0;
  const transformed = message
    .split(PRESERVED_TOKEN_PATTERN)
    .map((part, index) => {
      // Odd indices are the captured tokens that must be preserved
      if (index % 2 === 1) {
        return part;
      }
      textLength += part.length;
      return part.replace(/[a-zA-Z]/g, char => CHARACTER_MAP[char] ?? char);
    })
    .join('');

  const padding = '~'.repeat(Math.ceil(textLength * EXPANSION_FACTOR));
  const [open, close] = options?.fallback ? ['⟦', '⟧'] : ['[', ']'];

  return `${open}${transformed}${padding ? ` ${padding}` : ''}${close}`;
}
