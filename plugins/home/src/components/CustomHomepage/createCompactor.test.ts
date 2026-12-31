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
import { createCompactor } from './createCompactor';

const createLayout = () => [
  { i: 'b', x: 0, y: 2, w: 6, h: 3, moved: true },
  { i: 'a', x: 0, y: 2, w: 6, h: 2 },
  { i: 'c', x: 0, y: 9, w: 2, h: 1 },
  { i: 'd', x: 4, y: 1, w: 2, h: 2 },
];
const positions = (options: Parameters<typeof createCompactor>[0]) =>
  createCompactor(options)
    .compact(createLayout(), 6)
    .map(({ i, y }) => [i, y]);

describe('createCompactor', () => {
  it('should only let widgets cover each other when overlap is allowed', () => {
    expect(positions({})).toEqual([
      ['b', 2],
      ['a', 5],
      ['c', 7],
      ['d', 0],
    ]);
    expect(positions({ compactType: null })).toEqual([
      ['b', 2],
      ['a', 5],
      ['c', 9],
      ['d', 7],
    ]);
    expect(positions({ allowOverlap: true })).toEqual([
      ['b', 2],
      ['a', 2],
      ['c', 9],
      ['d', 1],
    ]);
    const layout = createLayout();
    expect(
      createCompactor({ compactType: null }).compact(layout, 6)[0].moved,
    ).toBe(false);
    expect(layout).toEqual(createLayout());
  });

  it('should only move widgets that are in the way', () => {
    const layout = [
      { i: 'a', x: 0, y: 1, w: 1, h: 4 },
      { i: 'b', x: 0, y: 1, w: 3, h: 4 },
      { i: 'c', x: 1, y: 7, w: 2, h: 4 },
      { i: 'd', x: 2, y: 0, w: 2, h: 5 },
    ];
    expect(
      createCompactor({ compactType: null })
        .compact(layout, 4)
        .map(({ i, y }) => [i, y]),
    ).toEqual([
      ['a', 1],
      ['b', 5],
      ['c', 9],
      ['d', 0],
    ]);
  });
});
