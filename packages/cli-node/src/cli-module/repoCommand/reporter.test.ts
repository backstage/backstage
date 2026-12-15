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

import { createReporter } from './reporter';

const ansi = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`, 'g');

function setup(options: { verbose: boolean; isTTY: boolean }) {
  const writes = new Array<string>();
  const reporter = createReporter({
    ...options,
    write: text => writes.push(text),
  });
  const strip = () => writes.join('').replace(ansi, '');
  return { reporter, strip, writes };
}

describe('createReporter', () => {
  it('prints one line per finished package without a terminal', () => {
    const { reporter, strip } = setup({ verbose: false, isTTY: false });
    reporter.begin(['a', 'b']);
    reporter.onStart('a');
    reporter.onOutput('a', Buffer.from('hidden\n'));
    reporter.onFinish('a', 'PASS');
    reporter.onFinish('b', 'INTERRUPTED');
    reporter.end();
    expect(strip()).toBe('PASS a (1/2)\nINTERRUPTED b (2/2)\n');
  });

  it('prefixes streamed output with the package name in verbose mode', () => {
    const { reporter, strip } = setup({ verbose: true, isTTY: true });
    reporter.begin(['a']);
    reporter.onOutput('a', Buffer.from('one\ntw'));
    reporter.onOutput('a', Buffer.from('o\nthree'));
    reporter.onFinish('a', 'FAIL');
    expect(strip()).toBe('[a] one\n[a] two\n[a] three\nFAIL a (1/1)\n');
  });

  it('redraws a live view in place on a terminal', () => {
    const { reporter, strip, writes } = setup({ verbose: false, isTTY: true });
    reporter.begin(['a', 'b', 'c']);
    reporter.onStart('a');
    reporter.onStart('b');
    reporter.onFinish('a', 'PASS');
    reporter.onFinish('b', 'FAIL');
    reporter.end();

    // Each redraw moves the cursor up over the previous block
    expect(
      writes.some(t => t.startsWith('\x1b[') && t.endsWith('A\x1b[0J')),
    ).toBe(true);
    const text = strip();
    expect(text).toContain('1 passed · 0 failed · 1 running · 1 queued');
    expect(text).toContain('FAIL b');
    expect(text).not.toContain('PASS a');
    expect(text).toContain('1 passed · 1 failed · 1 queued');
  });

  it('appends the summary of a package to its status line', () => {
    const plain = setup({ verbose: false, isTTY: false });
    plain.reporter.begin(['a', 'b']);
    plain.reporter.onFinish('a', 'PASS', '1 warning');
    plain.reporter.onFinish('b', 'FAIL', '2 errors');
    expect(plain.strip()).toBe(
      'PASS a: 1 warning (1/2)\nFAIL b: 2 errors (2/2)\n',
    );

    // The live view only prints a passing package that has a summary
    const live = setup({ verbose: false, isTTY: true });
    live.reporter.begin(['a', 'b', 'c']);
    live.reporter.onStart('a');
    live.reporter.onStart('b');
    live.reporter.onStart('c');
    live.reporter.onFinish('a', 'PASS', '1 warning');
    live.reporter.onFinish('b', 'PASS');
    live.reporter.onFinish('c', 'FAIL', '2 errors');
    live.reporter.end();
    const text = live.strip();
    expect(text).toContain('PASS a: 1 warning\n');
    expect(text).not.toContain('PASS b');
    expect(text).toContain('FAIL c: 2 errors\n');
    expect(text).toContain('2 passed · 1 failed');
  });

  it('shows running packages as interrupted without spinner or queue', () => {
    for (const isTTY of [true, false]) {
      const { reporter, strip } = setup({ verbose: false, isTTY });
      reporter.begin(['a', 'b', 'c']);
      reporter.onStart('a');
      reporter.onStart('b');
      reporter.onFinish('a', 'PASS');
      reporter.interrupt();
      const text = strip();
      expect(text).toContain('INTERRUPTED b');
      expect(text).not.toContain('INTERRUPTED a');
      expect(text.trim().split('\n').pop()).toBe(
        isTTY ? '1 passed · 0 failed · 1 interrupted' : 'INTERRUPTED b (2/3)',
      );
    }
  });

  it('reports skipped packages in every mode', () => {
    const line = setup({ verbose: false, isTTY: false });
    line.reporter.begin(['a', 'b']);
    line.reporter.onSkipped('a');
    expect(line.strip()).toBe('SKIPPED a (1/2)\n');

    const verbose = setup({ verbose: true, isTTY: false });
    verbose.reporter.begin(['a']);
    verbose.reporter.onSkipped('a');
    expect(verbose.strip()).toBe('SKIPPED a (1/1)\n');

    const live = setup({ verbose: false, isTTY: true });
    live.reporter.begin(['a', 'b']);
    live.reporter.onSkipped('a');
    live.reporter.end();
    expect(live.strip()).toContain(
      '0 passed · 1 skipped · 0 failed · 1 queued',
    );
  });

  it('clears the live block before printing the output of a failure', () => {
    const { reporter, writes } = setup({ verbose: false, isTTY: true });
    reporter.begin(['a']);
    reporter.onStart('a');
    reporter.onOutput('a', Buffer.from('boom\n'));
    writes.length = 0;
    reporter.onFinish('a', 'FAIL');
    reporter.end();

    const clear = writes.findIndex(t => t.endsWith('A\x1b[0J'));
    const output = writes.findIndex(t => t.includes('last output'));
    expect(clear).toBeGreaterThanOrEqual(0);
    expect(clear).toBeLessThan(output);
  });
});
