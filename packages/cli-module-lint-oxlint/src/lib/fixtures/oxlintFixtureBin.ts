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

// Stand-in Oxlint binary: echoes its arguments, serves per-invocation exit
// codes, and can abort or delay its report to exercise dispatcher behavior.
// The types are erased at runtime; what remains is plain CommonJS.

const args = process.argv.slice(2);
console.log(`fixture ${JSON.stringify(args)}`);
if (process.env.OXLINT_STDERR) {
  console.error(process.env.OXLINT_STDERR);
}

// Each target directory carries its own exit code, so parallel spawns
// stay deterministic without shared state.
const codeByArg = new Map(
  (process.env.OXLINT_EXIT_CODE_BY || '')
    .split(';')
    .filter(Boolean)
    .map((pair: string) => {
      const sep = pair.lastIndexOf('=');
      return [pair.slice(0, sep), pair.slice(sep + 1)];
    }),
);
process.exitCode = 0;
for (const arg of args) {
  const code = codeByArg.get(arg);
  if (code !== undefined) {
    process.exitCode = Number(code);
    break;
  }
}

const serialized = JSON.stringify(args);
if (
  process.env.OXLINT_ABORT_ARG &&
  serialized.includes(process.env.OXLINT_ABORT_ARG)
) {
  process.abort();
}
if (
  process.env.OXLINT_LATE_ARG &&
  serialized.includes(process.env.OXLINT_LATE_ARG)
) {
  // Report only after the other target has had every chance to crash the
  // dispatch; a dispatcher that stops waiting on first failure loses this.
  setTimeout(() => {
    console.log(`late report for ${process.env.OXLINT_LATE_ARG}`);
  }, 750);
}
