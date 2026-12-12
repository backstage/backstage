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

export interface ExecErrorDetails {
  code?: number | string;
  stdout?: string;
  stderr?: string;
}

/**
 * Extracts the fields of an error produced by child_process execFile/spawn
 * when using promisify, without assuming its exact shape.
 */
export function execErrorDetails(error: unknown): ExecErrorDetails {
  if (typeof error !== 'object' || error === null) {
    return {};
  }
  const { code, stdout, stderr } = error as Record<string, unknown>;
  return {
    code:
      typeof code === 'number' || typeof code === 'string' ? code : undefined,
    stdout: typeof stdout === 'string' ? stdout : undefined,
    stderr: typeof stderr === 'string' ? stderr : undefined,
  };
}

/** Best-effort human-readable message for an unknown caught value. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.stack ?? error.message;
  }
  return String(error);
}

/** Extracts an HTTP-like status code from an unknown error, if present. */
export function errorStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) {
    return undefined;
  }
  const { status } = error as Record<string, unknown>;
  return typeof status === 'number' ? status : undefined;
}
