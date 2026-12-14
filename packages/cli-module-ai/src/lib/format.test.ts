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

import type { ResolveSelectionResult } from './resolveContext';
import { escapeControl, escapeJson, formatSelectionHuman } from './format';

describe('escapeControl', () => {
  it('escapes control characters and keeps other text', () => {
    expect(escapeControl('plain ✔ text')).toBe('plain ✔ text');
    expect(escapeControl('a\u001b[31mred\u0007\nb\u007f\u009bc')).toBe(
      'a\\x1b[31mred\\x07\\x0ab\\x7f\\x9bc',
    );
  });
});

describe('escapeJson', () => {
  it('escapes DEL, C1 controls and line separators, and leaves valid JSON', () => {
    const value = { a: 'x\u007fy\u009bz\u2028\u2029 ✔\u001b' };
    const out = escapeJson(JSON.stringify(value));
    expect(out).toBe('{"a":"x\\u007fy\\u009bz\\u2028\\u2029 ✔\\u001b"}');
    expect(JSON.parse(out)).toEqual(value);
  });
});

describe('formatSelectionHuman', () => {
  it('formats the sections in ref order and escapes control characters in every field', () => {
    const result: ResolveSelectionResult = {
      context: {
        user: 'user:default/ja\u001bne',
        ownershipRefs: [],
        componentRef: 'component:default/svc\u0007',
        owner: 'group:default/a',
        system: undefined,
        groupRefs: ['group:default/x\u0007'],
        ancestorGroupRefs: [],
      },
      agents: ['claude-code'],
      decisions: [
        {
          ref: 'airesource:default/mine',
          name: 'mine',
          status: 'selected',
          via: 'scope',
          reason: 'owned by group:default/a',
        },
        {
          ref: 'airesource:default/oth\u001ber',
          name: 'oth',
          status: 'skipped',
          via: 'scope',
          reason: 'outside\u0007',
        },
      ],
    };
    const text = formatSelectionHuman(result);
    expect(text).toContain('Component:       component:default/svc\\x07');
    expect(text).toContain('User:            user:default/ja\\x1bne');
    expect(text).toContain('User groups:     group:default/x\\x07');
    expect(text).toMatch(
      /Selected \(1\)\n\s+✔ airesource:default\/mine\s+owned by/,
    );
    expect(text).toMatch(
      /Skipped \(1\)\n\s+○ airesource:default\/oth\\x1ber\s+outside\\x07/,
    );
    expect(text).toContain('1 selected, 1 skipped');
    expect(text).not.toContain('\u001b');
    expect(text).not.toContain('\u0007');
  });
});
