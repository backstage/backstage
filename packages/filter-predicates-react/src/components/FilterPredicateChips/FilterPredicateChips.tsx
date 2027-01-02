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

import { useEffect, useRef, useState } from 'react';
import {
  Button,
  MenuAutocomplete,
  MenuItem,
  MenuSection,
  MenuTrigger,
  Popover,
  Tag,
  TagGroup,
} from '@backstage/ui';
import { RiAddLine } from '@remixicon/react';
import { Dialog } from 'react-aria-components';
import { FilterEditorRuleNode, FilterFieldDefinition } from '../../core';
import { FilterPredicateEditorState } from '../../hooks';
import { ClearAllButton } from '../ClearAllButton';
import { EditorViewProvider, useEditorView } from '../context';
import { FilterPredicateBuilder } from '../FilterPredicateBuilder';
import { FilterRuleEditor } from '../FilterRuleEditor';
import { describeRule } from '../labels';
import {
  FilterPredicateEditorMode,
  FilterPredicateEditorSlots,
} from '../types';
import styles from './FilterPredicateChips.module.css';

/**
 * Props for {@link FilterPredicateChips}.
 *
 * @public
 */
export interface FilterPredicateChipsProps {
  /** The editor state, from {@link useFilterPredicateEditor}. */
  editor: FilterPredicateEditorState;
  /** The accessible name of the list of filters. */
  label: string;
  /** Components that replace parts of the chip editor. */
  slots?: FilterPredicateEditorSlots;
  /** Called with short messages to announce to assistive technology. */
  onAnnounce?(message: string): void;
  /**
   * Called when the user asks to see conditions that can't be shown as
   * chips. Without it, those conditions are only counted.
   */
  onRequestMode?(mode: FilterPredicateEditorMode): void;
}

function groupFields(fields: FilterFieldDefinition[]) {
  const groups = new Map<string, FilterFieldDefinition[]>();
  for (const field of fields) {
    const group = field.group ?? 'Fields';
    groups.set(group, [...(groups.get(group) ?? []), field]);
  }
  return [...groups];
}

function ChipsView(props: { label: string }) {
  const { editor, announce, onRequestMode } = useEditorView();
  const { tree } = editor;
  const containerRef = useRef<HTMLDivElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const [openId, setOpenId] = useState<string>();
  const openIdRef = useRef<string>();
  openIdRef.current = openId;
  // Look up the open chip whenever the popover positions itself: a chip that
  // was just added from "+ Filter" isn't in the DOM yet when it is opened.
  const [anchorRef] = useState<React.RefObject<Element>>(() => ({
    get current() {
      const id = openIdRef.current;
      return id
        ? containerRef.current?.querySelector(`[data-key="${id}"]`) ?? null
        : null;
    },
  }));
  const knownIdsRef = useRef<Set<string>>();
  const dialogRef = useRef<HTMLElement>(null);
  const focusNewRuleRef = useRef(false);

  const showsChips = tree.conjunction === 'all' && !tree.negated;
  const rules = showsChips
    ? tree.children.filter((c): c is FilterEditorRuleNode => c.kind === 'rule')
    : [];
  const advancedCount = tree.children.length - rules.length;

  const open = (id: string) => setOpenId(id);

  // Open the editor of a condition that was just added from "+ Filter".
  useEffect(() => {
    const known = knownIdsRef.current;
    if (!known) {
      return;
    }
    const added = rules.find(r => !known.has(r.id));
    if (added) {
      knownIdsRef.current = undefined;
      focusNewRuleRef.current = true;
      open(added.id);
    }
  });

  // The field of a new condition is already chosen, so move focus to its
  // value, or to its operator when the operator takes no value. Waits a frame
  // so it runs after the dialog focuses itself.
  useEffect(() => {
    if (!openId || !focusNewRuleRef.current) {
      return undefined;
    }
    focusNewRuleRef.current = false;
    const frame = requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      const focusable = 'input, textarea, button, [tabindex="0"]';
      const target =
        dialog?.querySelector<HTMLElement>(
          `[data-filter-part="value"] :is(${focusable})`,
        ) ??
        dialog?.querySelector<HTMLElement>(
          `[data-filter-part="operator"] :is(${focusable})`,
        );
      target?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [openId]);

  const describe = (rule: FilterEditorRuleNode) =>
    describeRule(
      rule,
      editor.operators.find(o => o.id === rule.operatorId),
      rule.path ? editor.getField(rule.path) : undefined,
    );

  const remove = (id: string) => {
    const index = rules.findIndex(r => r.id === id);
    editor.ops.remove(id);
    announce('Filter removed');
    if (rules.length === 1 || index < 0) {
      addButtonRef.current?.focus();
    }
  };

  const openRule = rules.find(r => r.id === openId);

  return (
    <div ref={containerRef} className={styles.root} data-filter-view>
      {rules.length > 0 && (
        <TagGroup
          aria-label={props.label}
          onRemove={keys => [...keys].forEach(key => remove(String(key)))}
          className={styles.tags}
        >
          {rules.map(rule => (
            <Tag
              key={rule.id}
              id={rule.id}
              textValue={describe(rule)}
              onAction={() => open(rule.id)}
              size="medium"
            >
              {describe(rule)}
            </Tag>
          ))}
        </TagGroup>
      )}
      {advancedCount > 0 && (
        <Button
          size="small"
          variant="secondary"
          isDisabled={!onRequestMode}
          onPress={() => onRequestMode?.('advanced')}
        >
          {`+${advancedCount} advanced ${
            advancedCount === 1 ? 'condition' : 'conditions'
          }`}
        </Button>
      )}
      {showsChips && (
        <MenuTrigger>
          <Button
            ref={addButtonRef}
            data-filter-add
            size="small"
            variant="tertiary"
            iconStart={<RiAddLine />}
          >
            Filter
          </Button>
          <MenuAutocomplete
            aria-label="Fields"
            placeholder="Search fields"
            onAction={key => {
              const path = String(key);
              knownIdsRef.current = new Set(tree.children.map(c => c.id));
              editor.ops.addRule(tree.id, {
                path,
                operatorId: editor.getOperatorsFor(path)[0]?.id,
              });
              announce('Filter added');
            }}
          >
            {groupFields(editor.fields).map(([group, fields]) => (
              <MenuSection key={group} title={group}>
                {fields.map(field => (
                  <MenuItem key={field.path} id={field.path}>
                    {field.label}
                  </MenuItem>
                ))}
              </MenuSection>
            ))}
          </MenuAutocomplete>
        </MenuTrigger>
      )}
      <ClearAllButton />
      <Popover
        triggerRef={anchorRef}
        isOpen={!!openRule}
        onOpenChange={isOpen => !isOpen && setOpenId(undefined)}
        placement="bottom start"
      >
        {openRule && (
          <Dialog
            ref={dialogRef}
            aria-label="Edit filter"
            className={styles.dialog}
          >
            <FilterRuleEditor rule={openRule} orientation="vertical" />
            <div className={styles.dialogActions}>
              <Button
                size="small"
                variant="primary"
                onPress={() => setOpenId(undefined)}
              >
                Done
              </Button>
            </div>
          </Dialog>
        )}
      </Popover>
    </div>
  );
}

/**
 * Edits a filter as a row of chips, one per condition. Conditions that can't
 * be shown as chips, such as nested groups, are counted in a single button.
 *
 * @public
 */
export function FilterPredicateChips(props: FilterPredicateChipsProps) {
  const { editor, label, slots, onAnnounce, onRequestMode } = props;
  return (
    <EditorViewProvider
      editor={editor}
      slots={slots}
      onAnnounce={onAnnounce}
      onRequestMode={onRequestMode}
      NestedEditor={FilterPredicateBuilder}
    >
      <ChipsView label={label} />
    </EditorViewProvider>
  );
}
