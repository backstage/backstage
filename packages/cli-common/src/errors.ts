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

import { CustomErrorBase } from '@backstage/errors';

/**
 * Error thrown when a child process is terminated by a signal.
 * @public
 */
export class SignalError extends CustomErrorBase {
  /** The signal that terminated the child process. */
  readonly signal: NodeJS.Signals | string;

  constructor(signal: NodeJS.Signals | string, command?: string) {
    super(
      command
        ? `Command '${command}' was terminated by signal ${signal}`
        : `Child was terminated by signal ${signal}`,
    );
    this.signal = signal;
  }
}

/**
 * Error thrown when a child process exits with a non-zero code.
 * @public
 */
export class ExitCodeError extends CustomErrorBase {
  /** The exit code of the child process. */
  readonly code: number;

  constructor(code: number, command?: string) {
    super(
      command
        ? `Command '${command}' exited with code ${code}`
        : `Child exited with code ${code}`,
    );
    this.code = code;
  }
}
