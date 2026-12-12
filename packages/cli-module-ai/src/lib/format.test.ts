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

import { escapeControl, escapeJson } from './format';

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
