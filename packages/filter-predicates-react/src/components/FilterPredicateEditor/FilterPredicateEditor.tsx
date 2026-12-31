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

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Button,
  MenuListBox,
  MenuListBoxItem,
  MenuTrigger,
  VisuallyHidden,
} from '@backstage/ui';
import { RiArrowDownSLine } from '@remixicon/react';
import {
  useFilterPredicateEditor,
  UseFilterPredicateEditorOptions,
} from '../../hooks';
import { ClearAllButton } from '../ClearAllButton';
import { EditorViewProvider } from '../context';
import { FilterPredicateBuilder } from '../FilterPredicateBuilder';
import { FilterPredicateChips } from '../FilterPredicateChips';
import { FilterPredicateCode } from '../FilterPredicateCode';
import {
  FilterPredicateEditorMode,
  FilterPredicateEditorSlots,
} from '../types';
import styles from './FilterPredicateEditor.module.css';

/**
 * Props for {@link FilterPredicateEditor}.
 *
 * @public
 */
export interface FilterPredicateEditorProps
  extends UseFilterPredicateEditorOptions {
  /** The modes to offer, in order. Defaults to all three. */
  modes?: FilterPredicateEditorMode[];
  /** The current mode, for a controlled editor. */
  mode?: FilterPredicateEditorMode;
  /** The initial mode. Defaults to the first of `modes`. */
  defaultMode?: FilterPredicateEditorMode;
  /** Called when the user switches mode. */
  onModeChange?(mode: FilterPredicateEditorMode): void;
  /** The accessible name of the editor. Required unless `aria-labelledby` is given. */
  label?: string;
  /** The ID of an element that labels the editor, instead of `label`. */
  'aria-labelledby'?: string;
  /** The number of items that match the filter, announced when it changes. */
  matchCount?: number;
  /** Components that replace parts of the editor. */
  slots?: FilterPredicateEditorSlots;
  /** A class name added to the editor's root element. */
  className?: string;
}

const modeLabels: Record<FilterPredicateEditorMode, string> = {
  simple: 'Simple',
  advanced: 'Advanced',
  json: 'JSON',
};

const modeMenuLabels: Record<FilterPredicateEditorMode, string> = {
  simple: 'Simple',
  advanced: 'Advanced',
  json: 'Edit as JSON',
};

// A compact menu for switching views, kept out of the way because most users
// stay in one view.
function ModeMenu(props: {
  modes: FilterPredicateEditorMode[];
  mode: FilterPredicateEditorMode;
  onChange(mode: FilterPredicateEditorMode): void;
}) {
  const { modes, mode, onChange } = props;
  const [isOpen, setOpen] = useState(false);
  return (
    <MenuTrigger isOpen={isOpen} onOpenChange={setOpen}>
      <Button
        size="small"
        variant="tertiary"
        aria-label={`Editor view: ${modeLabels[mode]}`}
        iconEnd={<RiArrowDownSLine />}
      >
        {modeLabels[mode]}
      </Button>
      <MenuListBox
        aria-label="Editor view"
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[mode]}
        onSelectionChange={keys => {
          const [key] = [...keys];
          if (key) {
            onChange(key as FilterPredicateEditorMode);
          }
          setOpen(false);
        }}
        placement="bottom start"
      >
        {modes.map(m => (
          <MenuListBoxItem key={m} id={m}>
            {modeMenuLabels[m]}
          </MenuListBoxItem>
        ))}
      </MenuListBox>
    </MenuTrigger>
  );
}

/**
 * Edits a filter predicate, as chips, as nested groups of conditions, or as
 * JSON.
 *
 * @public
 */
export function FilterPredicateEditor(props: FilterPredicateEditorProps) {
  const {
    modes = ['simple', 'advanced', 'json'],
    mode: controlledMode,
    defaultMode,
    onModeChange,
    label,
    'aria-labelledby': labelledBy,
    matchCount,
    slots,
    className,
    ...hookOptions
  } = props;
  const editor = useFilterPredicateEditor(hookOptions);
  const [uncontrolledMode, setUncontrolledMode] = useState(
    defaultMode ?? modes[0],
  );
  const mode = controlledMode ?? uncontrolledMode;
  const name = label ?? 'Filters';

  const [message, setMessage] = useState('');
  const announce = useCallback((text: string) => {
    // Clear first so that the same message is announced again.
    setMessage('');
    setTimeout(() => setMessage(text), 50);
  }, []);

  const firstCount = useRef(true);
  useEffect(() => {
    if (matchCount === undefined) {
      return undefined;
    }
    if (firstCount.current) {
      firstCount.current = false;
      return undefined;
    }
    const timer = setTimeout(
      () =>
        setMessage(`${matchCount} ${matchCount === 1 ? 'match' : 'matches'}`),
      500,
    );
    return () => clearTimeout(timer);
  }, [matchCount]);

  const setMode = useCallback(
    (next: FilterPredicateEditorMode) => {
      if (!modes.includes(next)) {
        return;
      }
      setUncontrolledMode(next);
      onModeChange?.(next);
    },
    [modes, onModeChange],
  );

  const viewProps = {
    editor,
    label: name,
    slots,
    onAnnounce: announce,
    onRequestMode: setMode,
  };

  return (
    <div
      role="group"
      aria-label={labelledBy ? undefined : name}
      aria-labelledby={labelledBy}
      className={[styles.root, className].filter(Boolean).join(' ')}
    >
      {modes.length > 1 && (
        <div className={styles.toolbar}>
          <ModeMenu modes={modes} mode={mode} onChange={setMode} />
        </div>
      )}
      {mode === 'simple' && <FilterPredicateChips {...viewProps} />}
      {mode === 'advanced' && <FilterPredicateBuilder {...viewProps} />}
      {mode === 'json' && (
        <EditorViewProvider editor={editor} onAnnounce={announce}>
          <div className={styles.code} data-filter-view>
            <FilterPredicateCode
              label={`${name} as JSON`}
              value={editor.predicate}
              onChange={hookOptions.onChange}
              actions={
                <>
                  <ClearAllButton />
                  {/* Changes made in another view and not yet applied can
                      still be thrown away from here. */}
                  {hookOptions.applyMode === 'manual' && editor.isDirty && (
                    <Button
                      size="small"
                      variant="tertiary"
                      onPress={editor.reset}
                    >
                      Discard changes
                    </Button>
                  )}
                </>
              }
            />
          </div>
        </EditorViewProvider>
      )}
      {hookOptions.applyMode === 'manual' && mode !== 'json' && (
        <div className={styles.applyBar}>
          <Button
            size="small"
            variant="primary"
            isDisabled={!editor.isDirty}
            onPress={editor.apply}
          >
            Apply
          </Button>
          <Button
            size="small"
            variant="tertiary"
            isDisabled={!editor.isDirty}
            onPress={editor.reset}
          >
            Discard changes
          </Button>
        </div>
      )}
      <VisuallyHidden role="status" aria-live="polite">
        {message}
      </VisuallyHidden>
    </div>
  );
}
