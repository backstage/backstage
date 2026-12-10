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

import chalk from 'chalk';

// chalk 4 does not read NO_COLOR itself, and plain output is the safe default
// for pipes, which chalk already detects.
if (process.env.NO_COLOR) {
  chalk.level = 0;
}

export const symbols = {
  ok: chalk.green('✔'),
  fail: chalk.red('✖'),
  skip: chalk.dim('○'),
};

export const style = {
  heading: (text: string) => chalk.bold(text),
  label: (text: string) => chalk.dim(text),
  ref: (text: string) => chalk.cyan(text),
  muted: (text: string) => chalk.dim(text),
};

/** Strips the kind and namespace from an entity ref, `kind:default/name`. */
export function shortName(ref: string): string {
  return ref.slice(ref.lastIndexOf('/') + 1);
}

/**
 * Escapes C0, DEL and C1 control characters as `\xNN`, so that text from the
 * catalog cannot send terminal escape sequences when it is printed.
 */
export function escapeControl(text: string): string {
  return text.replace(
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u001f\u007f-\u009f]/g,
    char => `\\x${char.charCodeAt(0).toString(16).padStart(2, '0')}`,
  );
}

/**
 * Escapes the characters that `JSON.stringify` leaves as they are but that
 * terminals or line-based readers act on: DEL, C1 control characters and the
 * line and paragraph separators. The result is still the same JSON.
 */
export function escapeJson(json: string): string {
  return json.replace(
    // eslint-disable-next-line no-control-regex
    /[\u007f-\u009f\u2028\u2029]/g,
    char => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}
