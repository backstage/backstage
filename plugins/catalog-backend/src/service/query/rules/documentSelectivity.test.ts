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

import { Knex } from 'knex';
import {
  isSmallDocumentResult,
  SearchDocumentCounts,
} from './documentSelectivity';

const leaf = { key: 'spec.owner', values: ['a'] };
const filter = { 'spec.owner': 'a' };

function fakeKnex() {
  let n = 0;
  const gates: Array<() => void> = [];
  const raw = jest.fn(async (_sql: string, bindings: unknown[]) => {
    n += 1;
    const current = String(n);
    await new Promise<void>(resolve => gates.push(resolve));
    // one row per leaf, each counted as the number of statements so far
    const rows = [];
    for (let i = 0; i < bindings.length; i++) {
      if (typeof bindings[i] === 'number' && i % 4 === 0) {
        rows.push({ i: bindings[i], n: current });
      }
    }
    return { rows };
  });
  const release = async () => {
    while (gates.length) {
      gates.shift()!();
    }
    await new Promise(process.nextTick);
  };
  return { knex: { raw } as unknown as Knex, raw, release };
}

describe('SearchDocumentCounts', () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['nextTick'] });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('waits for an unknown count, once for concurrent requests', async () => {
    const counts = new SearchDocumentCounts();
    const { knex, raw, release } = fakeKnex();
    const first = counts.prime(knex, filter);
    const second = counts.prime(knex, filter);
    await release();
    await Promise.all([first, second]);
    expect(raw).toHaveBeenCalledTimes(1);
    expect(counts.count(leaf)).toBe(1);
  });

  it('skips counts for filters answered by fixed columns alone', async () => {
    const counts = new SearchDocumentCounts();
    const { knex, raw, release } = fakeKnex();
    const primed = counts.prime(knex, { kind: 'component' });
    await release();
    await primed;
    expect(raw).not.toHaveBeenCalled();
  });

  it('bounds cold probes without treating a partial union as small', async () => {
    const counts = new SearchDocumentCounts();
    const { knex, raw, release } = fakeKnex();
    const many = Array.from({ length: 51 }, (_, i) => ({
      'spec.owner': String(i),
    }));
    const first = counts.prime(knex, { $any: many });
    const second = counts.prime(knex, { $any: many });
    await release();
    await Promise.all([first, second]);
    expect(raw).toHaveBeenCalledTimes(1);
    expect(raw.mock.calls[0][1]).toHaveLength(16 * 4);
    expect(isSmallDocumentResult({ $any: many }, counts)).toBe(false);
    expect(isSmallDocumentResult({ $all: many }, counts)).toBe(true);

    // Fresh counts should not consume the next request's budget.
    for (let i = 0; i < 3; i++) {
      const next = counts.prime(knex, { $any: many });
      await release();
      await next;
    }
    expect(raw.mock.calls.map(([, bindings]) => bindings.length / 4)).toEqual([
      16, 16, 16, 3,
    ]);
    expect(isSmallDocumentResult({ $any: many }, counts)).toBe(true);

    jest.advanceTimersByTime(12 * 60_000);
    for (let i = 0; i < 4; i++) {
      await counts.prime(knex, { $any: many });
      await release();
    }
    expect(counts.count({ key: 'spec.owner', values: ['50'] })).toBe(8);
  });

  it('drops a disproven count even during a background refresh', async () => {
    const counts = new SearchDocumentCounts();
    const { knex, release } = fakeKnex();
    const primed = counts.prime(knex, filter);
    await release();
    await primed;
    jest.advanceTimersByTime(12 * 60_000);
    await counts.prime(knex, filter);
    counts.invalidate(filter);
    await release();
    expect(counts.isSelective(leaf)).toBe(false);
    const retried = counts.prime(knex, filter);
    await release();
    await retried;
    expect(counts.count(leaf)).toBe(3);
  });

  it('uses an expired count while refreshing it once in the background', async () => {
    const counts = new SearchDocumentCounts();
    const { knex, raw, release } = fakeKnex();
    const primed = counts.prime(knex, filter);
    await release();
    await primed;

    // within the spread of the time to live, nothing is counted again
    jest.advanceTimersByTime(8 * 60_000 - 1);
    await counts.prime(knex, filter);
    expect(raw).toHaveBeenCalledTimes(1);

    // past it, requests return at once with the old count
    jest.advanceTimersByTime(4 * 60_000 + 1);
    await counts.prime(knex, filter);
    await counts.prime(knex, filter);
    expect(counts.count(leaf)).toBe(1);
    expect(raw).toHaveBeenCalledTimes(2);

    await release();
    expect(counts.count(leaf)).toBe(2);
  });

  it('keeps an expired count when its refresh fails', async () => {
    const counts = new SearchDocumentCounts();
    const { knex, raw, release } = fakeKnex();
    const primed = counts.prime(knex, filter);
    await release();
    await primed;

    jest.advanceTimersByTime(12 * 60_000 + 1);
    raw.mockRejectedValueOnce(new Error('boom'));
    await counts.prime(knex, filter);
    await new Promise(process.nextTick);
    expect(counts.count(leaf)).toBe(1);

    await counts.prime(knex, filter);
    expect(raw).toHaveBeenCalledTimes(2);
    jest.advanceTimersByTime(30_000);
    await counts.prime(knex, filter);
    expect(raw).toHaveBeenCalledTimes(3);
    await release();
    // the failed statement did not count as one in the fake
    expect(counts.count(leaf)).toBe(2);
  });

  it('treats a count that fails to load as not selective, without failing', async () => {
    const counts = new SearchDocumentCounts();
    const { knex, raw, release } = fakeKnex();
    raw.mockRejectedValueOnce(new Error('timeout'));
    // a second request waits on the same failing statement
    const [first, second] = [
      counts.prime(knex, filter),
      counts.prime(knex, filter),
    ];
    await expect(first).resolves.toBeUndefined();
    await expect(second).resolves.toBeUndefined();
    expect(counts.isSelective(leaf)).toBe(false);

    const immediate = counts.prime(knex, filter);
    await release();
    await immediate;
    expect(raw).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(30_000);
    const primed = counts.prime(knex, filter);
    await release();
    await primed;
    expect(raw).toHaveBeenCalledTimes(2);
    expect(counts.isSelective(leaf)).toBe(true);
  });

  it('spreads expiry between 8 and 12 minutes', async () => {
    const counts = new SearchDocumentCounts();
    const { knex, raw, release } = fakeKnex();
    const random = jest.spyOn(Math, 'random');
    for (const [f, r] of [
      [{ 'spec.owner': 'a' }, 0],
      [{ 'spec.system': 'b' }, 0.999],
    ] as const) {
      random.mockReturnValue(r);
      const primed = counts.prime(knex, f);
      await release();
      await primed;
    }
    random.mockRestore();
    raw.mockClear();

    jest.advanceTimersByTime(8 * 60_000);
    await counts.prime(knex, { 'spec.owner': 'a', 'spec.system': 'b' });
    expect(raw).toHaveBeenCalledTimes(1);
    expect(raw.mock.calls[0][1]).toEqual([0, 'spec.owner', ['a'], 50_001]);
    await release();

    jest.advanceTimersByTime(4 * 60_000);
    await counts.prime(knex, { 'spec.system': 'b' });
    expect(raw).toHaveBeenCalledTimes(2);
    await release();
  });
});
