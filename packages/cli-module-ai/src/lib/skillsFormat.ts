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

import { escapeControl } from './escape';
import { shellQuote as quote } from './shellQuote';
import { HOST_TOKEN_VARIABLES, keepsTokensFromHost } from './skillsEnv';
import { buildSkillsArgs, type SkillsInvocation } from './skillsPlan';

/**
 * Formats the command that the runner would run, for the user to run
 * themselves, with the same environment policy as the runner. Only the names
 * of inherited tokens are printed, never their values. In a dry run the
 * `--skill` value is the display-only placeholder `<name from SKILL.md>`,
 * which the runner replaces with the name from the fetched source.
 */
export function formatSkillsCommand(invocation: SkillsInvocation): string {
  const unset = keepsTokensFromHost(invocation.env)
    ? HOST_TOKEN_VARIABLES.filter(name => process.env[name] !== undefined)
    : [];
  const assignments = Object.entries({
    ...(process.env.DISABLE_TELEMETRY === undefined
      ? { DISABLE_TELEMETRY: '1' }
      : {}),
    ...invocation.env,
  }).map(([name, value]) => `${name}=${quote(value)}`);
  // Control characters in values from the catalog are made visible, so that
  // printing the command cannot send escape sequences to the terminal.
  return escapeControl(
    [
      ...(unset.length > 0
        ? ['env', ...unset.flatMap(name => ['-u', name])]
        : []),
      ...assignments,
      'skills',
      ...buildSkillsArgs(invocation).map(quote),
    ].join(' '),
  );
}

/**
 * Prints the JSON result that `skills add --json` writes to standard output
 * as one line per skill, or as it is when it is not the expected array.
 */
export function formatSkillsJson(output: string): string {
  let results: unknown;
  try {
    results = JSON.parse(output);
  } catch {
    return output;
  }
  if (!Array.isArray(results)) {
    return output;
  }
  return results
    .map((result: { name?: string; status?: string; error?: string }) =>
      result.status === 'installed'
        ? `Installed ${result.name}`
        : `${result.name ?? 'skill'}: ${result.status ?? 'failed'}${
            result.error ? ` (${result.error})` : ''
          }`,
    )
    .join('\n');
}
