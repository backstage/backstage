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

/**
 * Writes an entry to every sink in a list, reporting each failure, so one
 * broken sink cannot break the others or the log output.
 *
 * @internal
 */
export function reportSinkFailure(
  kind: 'log entry' | 'audit event',
  error: unknown,
): void {
  const reported = error instanceof Error ? error : new Error(String(error));
  console.error(`Failed to write ${kind} to a sink: ${reported}`);
}

/**
 * Writes an entry to every sink in parallel, isolating each failure: a sink
 * that throws or rejects is reported to `onError` (or the console) without
 * rejecting or delaying the other sinks' own outcomes. The returned promise
 * never rejects. Slow sinks are awaited, so they delay the caller.
 *
 * @internal
 */
export async function writeToSinks<T>(
  sinks: Array<{ write(entry: T): void | Promise<void> }>,
  entry: T,
  kind: 'log entry' | 'audit event',
  onError?: (error: Error) => void,
): Promise<void> {
  await Promise.all(
    sinks.map(async sink => {
      try {
        await sink.write(entry);
      } catch (error) {
        const reported =
          error instanceof Error ? error : new Error(String(error));
        if (onError) {
          try {
            onError(reported);
          } catch {
            // onError must never reject the emission
          }
        } else {
          reportSinkFailure(kind, reported);
        }
      }
    }),
  );
}

/**
 * Writes an entry to every sink without waiting, reporting each failure.
 * For the synchronous hot path of log sinks.
 *
 * @internal
 */
export function writeToSinksSync<T>(
  sinks: Array<{ write(entry: T): void }>,
  entry: T,
  kind: 'log entry' | 'audit event',
): void {
  for (const sink of sinks) {
    try {
      sink.write(entry);
    } catch (error) {
      reportSinkFailure(kind, error);
    }
  }
}
