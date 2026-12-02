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

import chalk from 'chalk';

/** @internal */
export type PackageStatus = 'PASS' | 'FAIL' | 'INTERRUPTED' | 'SKIPPED';

/**
 * Presents the progress of a repo run.
 *
 * @internal
 */
export interface RunReporter {
  /** Called once with the names of all packages that will run */
  begin(names: string[]): void;
  onStart(name: string): void;
  onOutput(name: string, data: Buffer): void;
  onFinish(name: string, status: PackageStatus): void;
  /** Called instead of onStart and onFinish for a package that is skipped. The reason defaults to "unchanged". */
  onSkipped(name: string, reason?: string): void;
  /** Prints a message that must always be visible */
  message(text: string): void;
  /** Called when the run is interrupted, shows running packages as interrupted */
  interrupt(): void;
  /** Called when all packages are done, releases any terminal state */
  end(): void;
}

const SPINNER_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
const SPINNER_INTERVAL_MS = 80;
/** How many lines of a package's output are kept to print when it fails */
const MAX_TAIL_LINES = 50;

/**
 * Keeps the last lines of a package's output, so that the output of a
 * failing package can be shown without running with `--verbose`.
 */
class OutputTail {
  #partial = '';
  readonly #lines = new Array<string>();

  push(data: Buffer) {
    const text = this.#partial + data.toString();
    const lines = text.split(/\r?\n/);
    this.#partial = lines.pop() ?? '';
    this.#lines.push(...lines);
    if (this.#lines.length > MAX_TAIL_LINES) {
      this.#lines.splice(0, this.#lines.length - MAX_TAIL_LINES);
    }
  }

  /** Returns the buffered lines and clears the buffer */
  drain(): string[] {
    const lines = [...this.#lines];
    if (this.#partial) {
      lines.push(this.#partial);
    }
    this.#partial = '';
    this.#lines.length = 0;
    return lines;
  }
}

function statusLabel(status: PackageStatus): string {
  switch (status) {
    case 'PASS':
      return chalk.green('PASS');
    case 'SKIPPED':
      return chalk.cyan('SKIPPED');
    case 'FAIL':
      return chalk.red('FAIL');
    default:
      return chalk.yellow('INTERRUPTED');
  }
}

/**
 * Streams the output of each package as it arrives, with a name prefix on
 * every line.
 */
class VerboseReporter implements RunReporter {
  readonly #partial = new Map<string, string>();
  readonly #running = new Set<string>();

  constructor(private readonly write: (text: string) => void) {}

  begin() {}

  onStart(name: string) {
    this.#running.add(name);
  }

  onOutput(name: string, data: Buffer) {
    const text = (this.#partial.get(name) ?? '') + data.toString();
    const lines = text.split(/\r?\n/);
    this.#partial.set(name, lines.pop() ?? '');
    if (lines.length > 0) {
      this.write(lines.map(line => `[${name}] ${line}\n`).join(''));
    }
  }

  onFinish(name: string, status: PackageStatus) {
    this.#running.delete(name);
    const rest = this.#partial.get(name);
    this.#partial.delete(name);
    if (rest) {
      this.write(`[${name}] ${rest}\n`);
    }
    this.write(`[${name}] ${statusLabel(status)}\n`);
  }

  onSkipped(name: string, reason = 'unchanged') {
    this.write(`[${name}] ${statusLabel('SKIPPED')} (${reason})\n`);
  }

  message(text: string) {
    this.write(`${text}\n`);
  }

  interrupt() {
    for (const name of this.#running) {
      this.onFinish(name, 'INTERRUPTED');
    }
  }

  end() {}
}

/** Prints the buffered tail of a failing package's output */
function drainTail(
  write: (text: string) => void,
  name: string,
  tail: OutputTail | undefined,
) {
  const lines = tail?.drain() ?? [];
  if (lines.length === 0) {
    return;
  }
  write(`[${name}] last output:\n`);
  for (const line of lines) {
    write(`[${name}] ${line}\n`);
  }
}

/** Prints one line for each finished package, used when not on a terminal. */
class LineReporter implements RunReporter {
  #total = 0;
  #done = 0;
  readonly #running = new Set<string>();
  readonly #tails = new Map<string, OutputTail>();

  constructor(private readonly write: (text: string) => void) {}

  begin(names: string[]) {
    this.#total = names.length;
    this.#done = 0;
  }

  onStart(name: string) {
    this.#running.add(name);
  }

  onOutput(name: string, data: Buffer) {
    let tail = this.#tails.get(name);
    if (!tail) {
      tail = new OutputTail();
      this.#tails.set(name, tail);
    }
    tail.push(data);
  }

  onFinish(name: string, status: PackageStatus) {
    this.#running.delete(name);
    this.#done += 1;
    if (status === 'FAIL') {
      drainTail(this.write, name, this.#tails.get(name));
    }
    this.#tails.delete(name);
    this.write(
      `${statusLabel(status)} ${name} (${this.#done}/${this.#total})\n`,
    );
  }

  onSkipped(name: string, reason = 'unchanged') {
    this.#done += 1;
    this.write(
      `${statusLabel('SKIPPED')} ${name} (${reason}) (${this.#done}/${
        this.#total
      })\n`,
    );
  }

  message(text: string) {
    this.write(`${text}\n`);
  }

  interrupt() {
    for (const name of this.#running) {
      this.onFinish(name, 'INTERRUPTED');
    }
  }

  end() {}
}

/**
 * Redraws a block in place on a terminal, with a summary line and one line
 * for each running package. Failures are printed above the block as they
 * happen so that they stay in the scrollback.
 */
class LiveReporter implements RunReporter {
  readonly #running = new Set<string>();
  readonly #tails = new Map<string, OutputTail>();
  #queued = 0;
  #passed = 0;
  #skipped = 0;
  #failed = 0;
  #interrupted = 0;
  #frame = 0;
  #drawnLines = 0;
  #timer?: NodeJS.Timeout;

  constructor(private readonly write: (text: string) => void) {}

  begin(names: string[]) {
    this.#queued = names.length;
    this.#passed = 0;
    this.#skipped = 0;
    this.#failed = 0;
    this.#interrupted = 0;
    this.#timer = setInterval(() => {
      this.#frame += 1;
      this.#draw();
    }, SPINNER_INTERVAL_MS);
    this.#timer.unref();
    this.#draw();
  }

  onStart(name: string) {
    this.#queued -= 1;
    this.#running.add(name);
    this.#draw();
  }

  onOutput(name: string, data: Buffer) {
    let tail = this.#tails.get(name);
    if (!tail) {
      tail = new OutputTail();
      this.#tails.set(name, tail);
    }
    tail.push(data);
  }

  onSkipped() {
    this.#queued -= 1;
    this.#skipped += 1;
    this.#draw();
  }

  // The reason is not shown on the terminal view, skipped packages are
  // counted together and listed by the other reporters

  onFinish(name: string, status: PackageStatus) {
    this.#running.delete(name);
    if (status === 'PASS') {
      this.#passed += 1;
      this.#draw();
      return;
    }
    if (status === 'FAIL') {
      this.#failed += 1;
      drainTail(this.write, name, this.#tails.get(name));
    } else {
      this.#interrupted += 1;
    }
    this.#tails.delete(name);
    this.#print(`${statusLabel(status)} ${name}\n`);
  }

  message(text: string) {
    this.#print(`${text}\n`);
  }

  interrupt() {
    this.#stop();
    for (const name of this.#running) {
      this.#interrupted += 1;
      this.write(`${statusLabel('INTERRUPTED')} ${name}\n`);
    }
    this.#running.clear();
    this.#queued = 0;
    this.write(`${this.#summary()}\n`);
  }

  end() {
    this.#stop();
    this.write(`${this.#summary()}\n`);
  }

  #stop() {
    if (this.#timer) {
      clearInterval(this.#timer);
      this.#timer = undefined;
    }
    this.#clear();
  }

  #print(text: string) {
    this.#clear();
    this.write(text);
    this.#draw();
  }

  #clear() {
    if (this.#drawnLines > 0) {
      this.write(`\x1b[${this.#drawnLines}A\x1b[0J`);
      this.#drawnLines = 0;
    }
  }

  #summary(): string {
    return [
      chalk.green(`${this.#passed} passed`),
      ...(this.#skipped > 0 ? [chalk.cyan(`${this.#skipped} skipped`)] : []),
      this.#failed > 0 ? chalk.red(`${this.#failed} failed`) : '0 failed',
      ...(this.#interrupted > 0
        ? [chalk.yellow(`${this.#interrupted} interrupted`)]
        : []),
      ...(this.#running.size > 0 ? [`${this.#running.size} running`] : []),
      ...(this.#queued > 0 ? [`${this.#queued} queued`] : []),
    ].join(' · ');
  }

  #draw() {
    this.#clear();
    const spinner = chalk.cyan(
      SPINNER_FRAMES[this.#frame % SPINNER_FRAMES.length],
    );
    const lines = [
      this.#summary(),
      ...Array.from(this.#running).map(name => `  ${spinner} ${name}`),
    ];
    this.write(`${lines.join('\n')}\n`);
    this.#drawnLines = lines.length;
  }
}

/** @internal */
export function createReporter(options: {
  verbose: boolean;
  isTTY: boolean;
  write: (text: string) => void;
}): RunReporter {
  if (options.verbose) {
    return new VerboseReporter(options.write);
  }
  return options.isTTY
    ? new LiveReporter(options.write)
    : new LineReporter(options.write);
}
