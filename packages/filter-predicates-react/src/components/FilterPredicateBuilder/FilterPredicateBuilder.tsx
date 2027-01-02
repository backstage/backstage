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

import { useEffect, useId, useRef, useState } from 'react';
import {
  Button,
  ButtonIcon,
  Menu,
  MenuItem,
  MenuTrigger,
  Select,
  SubmenuTrigger,
  Switch,
  Text,
  VisuallyHidden,
} from '@backstage/ui';
import {
  RiAddLine,
  RiArrowDownSLine,
  RiArrowRightSLine,
  RiMore2Line,
} from '@remixicon/react';
import {
  describeFilterPredicate,
  FilterEditorGroupNode,
  FilterEditorNode,
  FilterEditorRawNode,
  FilterEditorRuleNode,
  getFilterRuleError,
  serializeFilterEditorTree,
} from '../../core';
import { FilterPredicateEditorState } from '../../hooks';
import { ClearAllButton } from '../ClearAllButton';
import { EditorViewProvider, useEditorView } from '../context';
import { FilterRuleEditor } from '../FilterRuleEditor';
import {
  FilterNodeAction,
  FilterPredicateEditorMode,
  FilterPredicateEditorSlots,
  FilterRuleActionsProps,
} from '../types';
import styles from './FilterPredicateBuilder.module.css';

/**
 * Props for {@link FilterPredicateBuilder}.
 *
 * @public
 */
export interface FilterPredicateBuilderProps {
  /** The editor state, from {@link useFilterPredicateEditor}. */
  editor: FilterPredicateEditorState;
  /** The accessible name of the builder. */
  label: string;
  /** Components that replace parts of the builder. */
  slots?: FilterPredicateEditorSlots;
  /** Called with short messages to announce to assistive technology. */
  onAnnounce?(message: string): void;
  /** Called when the user asks for another mode, for example "Edit in JSON". */
  onRequestMode?(mode: FilterPredicateEditorMode): void;
}

interface GroupInfo {
  id: string;
  label: string;
  depth: number;
  /** The ids of the group and everything inside it. */
  contains: Set<string>;
}

function collectGroups(root: FilterEditorGroupNode): GroupInfo[] {
  const groups: GroupInfo[] = [];
  let count = 0;
  const visit = (group: FilterEditorGroupNode, depth: number): string[] => {
    const info: GroupInfo = {
      id: group.id,
      label:
        depth === 1
          ? 'Top level'
          : `Group ${++count} (${group.conjunction === 'all' ? 'all' : 'any'})`,
      depth,
      contains: new Set([group.id]),
    };
    groups.push(info);
    for (const child of group.children) {
      info.contains.add(child.id);
      if (child.kind === 'group') {
        visit(child, depth + 1).forEach(id => info.contains.add(id));
      }
    }
    return [...info.contains];
  };
  visit(root, 1);
  return groups;
}

function numberRules(root: FilterEditorGroupNode): Map<string, number> {
  const numbers = new Map<string, number>();
  const visit = (node: FilterEditorNode) => {
    if (node.kind === 'group') {
      node.children.forEach(visit);
    } else {
      numbers.set(node.id, numbers.size + 1);
    }
  };
  visit(root);
  return numbers;
}

const conjunctionOptions = [
  { id: 'all', label: 'all' },
  { id: 'any', label: 'any' },
];

function groupHeading(group: FilterEditorGroupNode) {
  return `${group.conjunction === 'all' ? 'All' : 'Any'} of the following${
    group.negated ? ', negated' : ''
  }`;
}

function focusNode(container: HTMLElement | null, id: string | undefined) {
  if (!container || !id) {
    return;
  }
  const target = container.querySelector<HTMLElement>(
    `[data-node-id="${id}"] button, [data-node-id="${id}"] input, [data-focus-id="${id}"]`,
  );
  target?.focus();
}

/**
 * The built-in actions menu for a condition or group.
 *
 * @public
 */
export function FilterRuleActions(props: FilterRuleActionsProps) {
  const { label, actions } = props;
  const run = (list: FilterNodeAction[], key: string) =>
    list.find(a => a.id === key)?.onAction?.();
  return (
    <MenuTrigger>
      <ButtonIcon
        aria-label={label}
        icon={<RiMore2Line />}
        size="small"
        variant="tertiary"
      />
      <Menu
        placement="bottom end"
        onAction={key => run(actions, String(key))}
        disabledKeys={actions.filter(a => a.isDisabled).map(a => a.id)}
      >
        {actions.map(action =>
          action.children ? (
            <SubmenuTrigger key={action.id}>
              <MenuItem id={action.id}>{action.label}</MenuItem>
              <Menu
                onAction={key => run(action.children!, String(key))}
                disabledKeys={action.children
                  .filter(a => a.isDisabled)
                  .map(a => a.id)}
              >
                {action.children.map(child => (
                  <MenuItem key={child.id} id={child.id}>
                    {child.label}
                  </MenuItem>
                ))}
              </Menu>
            </SubmenuTrigger>
          ) : (
            <MenuItem
              key={action.id}
              id={action.id}
              color={action.id === 'delete' ? 'danger' : undefined}
            >
              {action.label}
            </MenuItem>
          ),
        )}
      </Menu>
    </MenuTrigger>
  );
}

interface NodeViewProps {
  parent: FilterEditorGroupNode;
  index: number;
  depth: number;
  groups: GroupInfo[];
  ruleNumbers: Map<string, number>;
  onRemoved(nextFocusId: string | undefined): void;
}

function nextFocusAfterRemoval(parent: FilterEditorGroupNode, index: number) {
  const sibling = parent.children[index + 1] ?? parent.children[index - 1];
  return sibling?.id ?? `add-${parent.id}`;
}

function RuleRow(props: NodeViewProps & { rule: FilterEditorRuleNode }) {
  const { rule, parent, index, depth, groups, ruleNumbers, onRemoved } = props;
  const { editor, slots, announce } = useEditorView();
  const labelId = useId();
  const errorId = useId();
  const number = ruleNumbers.get(rule.id);
  // A condition added empty doesn't show its error until the user has moved
  // on from it, so they aren't told off before they've had a chance to fill
  // it in. Conditions loaded from an existing filter show errors right away.
  const [touched, setTouched] = useState(() => rule.path !== undefined);
  const error = touched
    ? getFilterRuleError(rule, editor.operators)
    : undefined;
  const RuleActions = slots.RuleActions ?? FilterRuleActions;

  const actions: FilterNodeAction[] = [
    {
      id: 'duplicate',
      label: 'Duplicate',
      onAction: () => {
        editor.ops.duplicate(rule.id);
        announce('Condition duplicated');
      },
    },
    {
      id: 'wrap',
      label: 'Wrap in group',
      isDisabled: depth >= editor.maxDepth,
      onAction: () => {
        editor.ops.wrapInGroup(rule.id);
        announce('Condition wrapped in a group');
      },
    },
    {
      id: 'move-up',
      label: 'Move up',
      isDisabled: index === 0,
      onAction: () => {
        editor.ops.move(rule.id, parent.id, index - 1);
        announce('Condition moved up');
      },
    },
    {
      id: 'move-down',
      label: 'Move down',
      isDisabled: index === parent.children.length - 1,
      onAction: () => {
        editor.ops.move(rule.id, parent.id, index + 1);
        announce('Condition moved down');
      },
    },
    {
      id: 'move-to',
      label: 'Move to group',
      isDisabled: groups.length < 2,
      children: groups.map(group => ({
        id: group.id,
        label: group.label,
        isDisabled: group.id === parent.id,
        onAction: () => {
          const target = groups.find(g => g.id === group.id);
          const reason = editor.ops.move(
            rule.id,
            group.id,
            Number.MAX_SAFE_INTEGER,
          );
          announce(reason ?? `Condition moved to ${target?.label ?? 'group'}`);
        },
      })),
    },
    {
      id: 'delete',
      label: 'Delete',
      onAction: () => {
        const next = nextFocusAfterRemoval(parent, index);
        editor.ops.remove(rule.id);
        announce('Condition removed');
        onRemoved(next);
      },
    },
  ];

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-describedby={error ? errorId : undefined}
      className={styles.rule}
      data-node-id={rule.id}
      data-invalid={error ? true : undefined}
      onBlur={event => {
        // Only count focus moving elsewhere in the editor. Pickers open in
        // popovers outside the editor, and those shouldn't count as leaving.
        // Clear all is skipped too: it removes the condition anyway, and an
        // error appearing would shift the button away mid-click.
        const next = event.relatedTarget as HTMLElement | null;
        if (
          next &&
          !event.currentTarget.contains(next) &&
          !next.closest('[data-filter-clear]') &&
          event.currentTarget.closest('[data-filter-view]')?.contains(next)
        ) {
          setTouched(true);
        }
      }}
    >
      <VisuallyHidden id={labelId}>Condition {number}</VisuallyHidden>
      <div className={styles.ruleMain}>
        <FilterRuleEditor rule={rule} depth={depth} />
        {error && (
          <Text id={errorId} variant="body-small" color="danger">
            {error}
          </Text>
        )}
      </div>
      <RuleActions
        nodeId={rule.id}
        label={`Actions for condition ${number}`}
        actions={actions}
      />
    </div>
  );
}

function RawRow(props: NodeViewProps & { node: FilterEditorRawNode }) {
  const { node, parent, index, onRemoved } = props;
  const { editor, announce, onRequestMode } = useEditorView();
  const labelId = useId();
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className={styles.raw}
      data-node-id={node.id}
    >
      <Text id={labelId} variant="body-small" color="secondary">
        Advanced condition
      </Text>
      <pre className={styles.rawCode}>
        <code>{JSON.stringify(node.predicate)}</code>
      </pre>
      <div className={styles.rawActions}>
        {onRequestMode && (
          <Button
            size="small"
            variant="secondary"
            onPress={() => onRequestMode('json')}
          >
            Edit in JSON
          </Button>
        )}
        <Button
          size="small"
          variant="tertiary"
          onPress={() => {
            const next = nextFocusAfterRemoval(parent, index);
            editor.ops.remove(node.id);
            announce('Condition removed');
            onRemoved(next);
          }}
        >
          Delete
        </Button>
      </div>
    </div>
  );
}

function GroupView(
  props: Omit<NodeViewProps, 'parent' | 'index'> & {
    group: FilterEditorGroupNode;
    parent?: FilterEditorGroupNode;
    index?: number;
  },
) {
  const {
    group,
    parent,
    index = 0,
    depth,
    groups,
    ruleNumbers,
    onRemoved,
  } = props;
  const { editor, slots, announce } = useEditorView();
  const headingId = useId();
  const contentId = useId();
  const [collapsed, setCollapsed] = useState(false);
  const isRoot = !parent;
  const canAddGroup = depth < editor.maxDepth;
  const RuleActions = slots.RuleActions ?? FilterRuleActions;
  const heading = groupHeading(group);

  const actions: FilterNodeAction[] = [
    {
      id: 'add-rule',
      label: 'Add condition',
      onAction: () => {
        editor.ops.addRule(group.id);
        announce('Condition added');
      },
    },
    {
      id: 'add-group',
      label: canAddGroup
        ? 'Add group'
        : `Add group (groups can be ${editor.maxDepth} levels deep)`,
      isDisabled: !canAddGroup,
      onAction: () => {
        editor.ops.addGroup(group.id);
        announce('Group added');
      },
    },
  ];
  if (!isRoot) {
    actions.push(
      {
        id: 'duplicate',
        label: 'Duplicate',
        onAction: () => {
          editor.ops.duplicate(group.id);
          announce('Group duplicated');
        },
      },
      {
        id: 'unwrap',
        label: 'Unwrap group',
        onAction: () => {
          editor.ops.unwrapGroup(group.id);
          announce('Group unwrapped');
        },
      },
      {
        id: 'delete',
        label: 'Delete group',
        onAction: () => {
          const next = nextFocusAfterRemoval(parent, index);
          editor.ops.remove(group.id);
          announce('Group removed');
          onRemoved(next);
        },
      },
    );
  }

  const childProps = { depth: depth + 1, groups, ruleNumbers, onRemoved };

  return (
    <section
      role="group"
      aria-labelledby={headingId}
      className={styles.group}
      data-node-id={isRoot ? undefined : group.id}
      data-depth={depth}
    >
      <div className={styles.groupHeader}>
        <ButtonIcon
          aria-label={collapsed ? 'Expand group' : 'Collapse group'}
          aria-expanded={!collapsed}
          aria-controls={contentId}
          icon={collapsed ? <RiArrowRightSLine /> : <RiArrowDownSLine />}
          size="small"
          variant="tertiary"
          onPress={() => setCollapsed(c => !c)}
        />
        <VisuallyHidden id={headingId}>{heading}</VisuallyHidden>
        <div className={styles.match}>
          <Text variant="body-medium">Match</Text>
          <Select
            aria-label="Match"
            size="small"
            options={conjunctionOptions}
            value={group.conjunction}
            onChange={key => {
              if (key === 'all' || key === 'any') {
                editor.ops.setConjunction(group.id, key);
              }
            }}
            className={styles.matchSelect}
          />
          <Text variant="body-medium">of the following</Text>
        </div>
        <Switch
          label="Exclude matches"
          isSelected={group.negated}
          onChange={() => editor.ops.toggleNegated(group.id)}
        />
        <div className={styles.spacer} />
        <RuleActions
          nodeId={group.id}
          label={isRoot ? 'Filter actions' : `Actions for group`}
          actions={actions}
        />
      </div>
      <div id={contentId} className={styles.content}>
        {collapsed ? (
          <Text variant="body-small" color="secondary">
            {describeFilterPredicate(
              serializeFilterEditorTree(group, { operators: editor.operators })
                .predicate,
              { fields: editor.fields, operators: editor.operators },
            )}
          </Text>
        ) : (
          <>
            {group.children.length > 0 && (
              <ul className={styles.children}>
                {group.children.map((child, i) => (
                  <li key={child.id} className={styles.child}>
                    {child.kind === 'group' && (
                      <GroupView
                        {...childProps}
                        group={child}
                        parent={group}
                        index={i}
                      />
                    )}
                    {child.kind === 'rule' && (
                      <RuleRow
                        {...childProps}
                        depth={depth}
                        rule={child}
                        parent={group}
                        index={i}
                      />
                    )}
                    {child.kind === 'raw' && (
                      <RawRow
                        {...childProps}
                        node={child}
                        parent={group}
                        index={i}
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className={styles.groupFooter}>
              <Button
                size="small"
                variant="tertiary"
                iconStart={<RiAddLine />}
                data-focus-id={`add-${group.id}`}
                data-filter-add={isRoot || undefined}
                onPress={() => {
                  editor.ops.addRule(group.id);
                  announce('Condition added');
                }}
              >
                Add condition
              </Button>
              {canAddGroup && (
                <Button
                  size="small"
                  variant="tertiary"
                  iconStart={<RiAddLine />}
                  onPress={() => {
                    editor.ops.addGroup(group.id);
                    announce('Group added');
                  }}
                >
                  Add group
                </Button>
              )}
              {isRoot && <ClearAllButton />}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function BuilderTree(props: { label: string }) {
  const { editor } = useEditorView();
  const containerRef = useRef<HTMLDivElement>(null);
  const [pendingFocus, setPendingFocus] = useState<string>();

  useEffect(() => {
    if (pendingFocus) {
      focusNode(containerRef.current, pendingFocus);
      setPendingFocus(undefined);
    }
  }, [pendingFocus, editor.tree]);

  return (
    <div
      ref={containerRef}
      className={styles.root}
      data-filter-view
      role="region"
      aria-label={props.label}
    >
      <GroupView
        group={editor.tree}
        depth={1}
        groups={collectGroups(editor.tree)}
        ruleNumbers={numberRules(editor.tree)}
        onRemoved={setPendingFocus}
      />
    </div>
  );
}

/**
 * Edits a filter as nested groups of conditions.
 *
 * @public
 */
export function FilterPredicateBuilder(props: FilterPredicateBuilderProps) {
  const { editor, label, slots, onAnnounce, onRequestMode } = props;
  return (
    <EditorViewProvider
      editor={editor}
      slots={slots}
      onAnnounce={onAnnounce}
      onRequestMode={onRequestMode}
      NestedEditor={FilterPredicateBuilder}
    >
      <BuilderTree label={label} />
    </EditorViewProvider>
  );
}
