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
import type { ResolveSelectionResult } from './resolveContext';

// chalk 4 does not read NO_COLOR itself, and plain output is the safe default
// for pipes, which chalk already detects.
if (process.env.NO_COLOR) {
  chalk.level = 0;
}

export const symbols = {
  // Lazy getters, so that NO_COLOR toggled after import is honored, like style.
  get ok() {
    return chalk.green('✔');
  },
  get fail() {
    return chalk.red('✖');
  },
  get skip() {
    return chalk.dim('○');
  },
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

/**
 * Formats a {@link ResolveSelectionResult} for the terminal. Every value is
 * passed through {@link escapeControl} by the line builders, so that a new
 * field cannot be added unescaped.
 */
export function formatSelectionHuman(result: ResolveSelectionResult): string {
  const { context, decisions, agents } = result;
  const lines: string[] = [];
  const field = (
    label: string,
    value: string,
    styler: (text: string) => string = text => text,
  ) =>
    lines.push(
      `${style.label(`${label}:`.padEnd(17))}${styler(escapeControl(value))}`,
    );
  const list = (refs: string[]) => (refs.length > 0 ? refs.join(', ') : '-');
  field('Component', context.componentRef, style.heading);
  field('Owner', context.owner ?? '-');
  field('System', context.system ?? '-');
  field('User', context.user);
  field('User groups', list(context.groupRefs));
  field('Ancestor groups', list(context.ancestorGroupRefs));
  field('Target agents', list(agents));

  const selected = decisions.filter(d => d.status === 'selected');
  const skipped = decisions.filter(d => d.status !== 'selected');
  const width = Math.max(0, ...decisions.map(d => escapeControl(d.ref).length));
  const section = (title: string, items: typeof decisions, symbol: string) => {
    if (items.length === 0) return;
    lines.push('', style.heading(`${title} (${items.length})`));
    for (const item of items) {
      lines.push(
        `  ${symbol} ${style.ref(
          escapeControl(item.ref).padEnd(width),
        )}  ${style.muted(escapeControl(item.reason))}`,
      );
    }
  };
  if (decisions.length === 0) {
    lines.push('', '(no candidate skills)');
  }
  section('Selected', selected, symbols.ok);
  section('Skipped', skipped, symbols.skip);
  lines.push('', `${selected.length} selected, ${skipped.length} skipped`);
  return `${lines.join('\n')}\n`;
}
