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
import {
  collides,
  Compactor,
  getCompactor,
  Layout,
  LayoutItem,
} from 'react-grid-layout';
import { CustomHomepageGridProps } from './types';

// Moves an item down, and first the later items that it would hit on its way
function moveDown(item: LayoutItem, y: number, laterItems: LayoutItem[]) {
  item.y += 1;
  for (const [index, other] of laterItems.entries()) {
    // Items that come after one further down stay where they are
    if (other.y > item.y + item.h) {
      break;
    }
    if (collides(item, other)) {
      moveDown(other, y + item.h, laterItems.slice(index + 1));
    }
  }
  item.y = y;
}

// Keeps the positions, but moves widgets that would cover an earlier one down
function moveCollidingItemsDown(layout: Layout): Layout {
  // The grid marks the items it moves, and expects the mark to be cleared here
  const items: LayoutItem[] = layout.map(item => ({ ...item, moved: false }));
  items.forEach((item, index) => {
    const placed = items.slice(0, index);
    let collision = placed.find(other => collides(other, item));
    while (collision) {
      moveDown(item, collision.y + collision.h, items.slice(index + 1));
      collision = placed.find(other => collides(other, item));
    }
  });
  return items;
}

export function createCompactor(
  options: Pick<
    CustomHomepageGridProps,
    'compactType' | 'allowOverlap' | 'preventCollision'
  >,
): Compactor {
  const {
    compactType = 'vertical',
    allowOverlap = false,
    preventCollision = true,
  } = options;
  const compactor = getCompactor(compactType, allowOverlap, preventCollision);

  // Without a compact type the grid doesn't resolve collisions by itself, which
  // makes widgets cover each other when there are fewer columns
  return compactType === null && !allowOverlap
    ? { ...compactor, compact: moveCollidingItemsDown }
    : compactor;
}
