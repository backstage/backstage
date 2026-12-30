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

import run from '@monorepolint/cli';

// Preserve the repo's "fix [--check]" interface. Monorepolint defaults to
// checking and requires an explicit --fix to write files.
const args = process.argv.slice(2);
if (args.some(arg => !['--check', '--stats', '--verbose'].includes(arg))) {
  throw new Error('Usage: yarn fix [--check] [--stats] [--verbose]');
}
process.argv = [
  ...process.argv.slice(0, 2),
  'check',
  ...args.filter(arg => arg !== '--check'),
];
if (!args.includes('--check')) {
  process.argv.push('--fix');
}
run();
