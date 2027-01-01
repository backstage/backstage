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

import { RunChildProcess } from '@backstage/cli-common';

/**
 * Like child.waitForExit(), but waits for the child's output streams to close
 * before resolving or propagating an exit code or signal error.
 */
export async function waitForExitOrSignal(
  child: RunChildProcess,
): Promise<void> {
  // waitForExit settles on `exit`, which can be before the stdio streams are
  // drained. Wait for `close` too so that captured output is complete.
  const closed = new Promise<void>(resolve => {
    child.once('close', () => resolve());
    child.once('error', () => resolve());
  });
  try {
    await child.waitForExit();
  } finally {
    await closed;
  }
}
