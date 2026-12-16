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

import { detectAgents, resolveTargetAgents } from './detectAgent';

describe('detectAgent', () => {
  it('detects agents from documented harness environment variables only; prefers explicit --agent values and fails when nothing is known', async () => {
    // detects agents from documented harness environment variables only
    await (async () => {
      expect(detectAgents({ CLAUDECODE: '1' })).toEqual(['claude-code']);
      expect(detectAgents({ CURSOR_AGENT: '1' })).toEqual(['cursor']);
      expect(detectAgents({ CLAUDECODE: '1', CURSOR_AGENT: '1' })).toEqual([
        'claude-code',
        'cursor',
      ]);
      // Only the value "1" that the vendors document counts as present.
      expect(detectAgents({ CLAUDECODE: '0' })).toEqual([]);
      expect(detectAgents({ CLAUDECODE: 'false' })).toEqual([]);
      expect(detectAgents({ CURSOR_AGENT: 'true' })).toEqual([]);
      // Codex has no documented variable; CODEX_SANDBOX is only set in the macOS sandbox.
      expect(detectAgents({ CODEX_SANDBOX: 'seatbelt' })).toEqual([]);
      expect(detectAgents({})).toEqual([]);
    })();

    // prefers explicit --agent values and fails when nothing is known
    await (async () => {
      expect(
        resolveTargetAgents(['codex', 'cursor'], { CLAUDECODE: '1' }),
      ).toEqual(['codex', 'cursor']);
      expect(resolveTargetAgents([], { CLAUDECODE: '1' })).toEqual([
        'claude-code',
      ]);
      expect(() => resolveTargetAgents([], {})).toThrow(/--agent/);
    })();

    // rejects agent ids that skills has no directory for
    await (async () => {
      expect(() => resolveTargetAgents(['claudecode'])).toThrow(
        'Unknown agent "claudecode". Pass a known agent id, such as claude-code, codex or cursor.',
      );
      expect(() => resolveTargetAgents(['claude-code', 'nope'])).toThrow(
        'Unknown agent "nope"',
      );
    })();
  });
});
