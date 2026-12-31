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

import { useRef } from 'react';
import { Button } from '@backstage/ui';
import { useEditorView } from './context';

/**
 * Removes every condition. Each view places it in its own row of actions, and
 * it is hidden while the filter is empty.
 */
export function ClearAllButton() {
  const { editor, announce } = useEditorView();
  const ref = useRef<HTMLButtonElement>(null);

  if (editor.tree.children.length === 0) {
    return null;
  }

  return (
    <Button
      data-filter-clear
      ref={ref}
      size="small"
      variant="tertiary"
      onPress={() => {
        // The button disappears once the filter is empty, so move focus to
        // where a new filter starts in the same view.
        const view = ref.current?.closest('[data-filter-view]');
        editor.tree.children.forEach(c => editor.ops.remove(c.id));
        announce('All filters cleared');
        requestAnimationFrame(() =>
          view
            ?.querySelector<HTMLElement>('[data-filter-add], textarea')
            ?.focus(),
        );
      }}
    >
      Clear all
    </Button>
  );
}
