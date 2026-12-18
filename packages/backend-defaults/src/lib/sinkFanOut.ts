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
 * Fan-out helper for sink **Modules**. The **Interface** is the `write` slot
 * at the **Seam** (`*SinksServiceRef`); the **Implementation** (iteration +
 * per-sink isolation) lives here so fixes have **Locality**.
 *
 * The helper is intentionally small: two **Adapters** (log sync, audit async)
 * is a real seam; a generic over payload would be shallow and leak sync/async
 * choices to callers.
 *
 * @internal
 */
export function reportSinkFailure(kind: 'log entry' | 'audit event', error: unknown): void {
  const reported = error instanceof Error ? error : new Error(String(error));
  console.error(`Failed to write ${kind} to a sink: ${reported}`);
}

/**
 * Iterate sinks synchronously, isolating failures via {@link reportSinkFailure}.
 * @internal
 */
export function forEachSink<T>(sinks: Array<{ write(entry: T): void }>, entry: T, kind: 'log entry' | 'audit event'): void {
  for (const sink of sinks) {
    try {
      sink.write(entry);
    } catch (error) {
      reportSinkFailure(kind, error);
    }
  }
}

/**
 * Iterate sinks in parallel, isolating failures. Accepts sync or async sinks.
 * Mirrors {@link forEachSink} but awaits each `write` (Node-style async
 * fan-out; cf. `fs.write` vs `fs.writeSync`).
 * @internal
 */
export async function forEachSinkAsync<T>(
  sinks: Array<{ write(entry: T): void | Promise<void> }>,
  entry: T,
  kind: 'log entry' | 'audit event',
  onError?: (error: Error) => void,
): Promise<void> {
  await Promise.allSettled(
    sinks.map(async sink => {
      try {
        await sink.write(entry);
      } catch (error) {
        const reported = error instanceof Error ? error : new Error(String(error));
        if (onError) {
          try {
            onError(reported);
          } catch {
            // onError must never make the emission reject
          }
        } else {
          reportSinkFailure(kind, error);
        }
      }
    }),
  );
}
