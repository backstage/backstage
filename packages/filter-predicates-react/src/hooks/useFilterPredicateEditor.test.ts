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

import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { FilterPredicate } from '@backstage/filter-predicates';
import { FilterFieldDefinition } from '../core';
import {
  useFilterPredicateEditor,
  UseFilterPredicateEditorOptions,
} from './useFilterPredicateEditor';

const fields: FilterFieldDefinition[] = [
  { path: 'kind', label: 'Kind', type: 'enum' },
  { path: 'spec.type', label: 'Type', type: 'string' },
];

/** Renders the hook with its value held in state, like a real parent would. */
function renderEditor(
  initial: FilterPredicate | undefined,
  extra: Partial<UseFilterPredicateEditorOptions> = {},
) {
  const onChange = jest.fn();
  const rendered = renderHook(
    ({ external }: { external?: FilterPredicate }) => {
      const [value, setValue] = useState(initial);
      const [lastExternal, setLastExternal] = useState(external);
      if (external !== lastExternal) {
        setLastExternal(external);
        setValue(external);
      }
      const editor = useFilterPredicateEditor({
        value,
        onChange: v => {
          onChange(v);
          setValue(v);
        },
        fields,
        ...extra,
      });
      return { editor, value };
    },
    { initialProps: {} },
  );
  return { ...rendered, onChange };
}

describe('useFilterPredicateEditor', () => {
  it('reads the value without calling onChange, and reports changes', () => {
    const { result, onChange } = renderEditor({
      kind: 'Component',
      'spec.type': 'service',
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(result.current.editor.tree.children).toHaveLength(2);
    expect(result.current.editor.getField('kind')?.label).toBe('Kind');
    expect(
      result.current.editor.getOperatorsFor('kind').map(o => o.id),
    ).toContain('anyOf');

    // Adding an empty condition doesn't change the value.
    act(() => {
      expect(result.current.editor.ops.addRule('n1')).toBeUndefined();
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(result.current.editor.errors).toEqual([
      { nodeId: 'n4', message: 'Choose a field' },
    ]);

    // Several operations in one event build on each other.
    act(() => {
      result.current.editor.ops.setField('n4', 'spec.type');
      result.current.editor.ops.setValue('n4', ['website', 'api']);
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(result.current.value).toEqual({
      $all: [
        { kind: 'Component' },
        { 'spec.type': 'service' },
        { 'spec.type': { $in: ['website', 'api'] } },
      ],
    });
    expect(result.current.editor.errors).toEqual([]);
    expect(result.current.editor.isDirty).toBe(false);

    // Disallowed operations return the reason and change nothing.
    act(() => {
      expect(result.current.editor.ops.remove('n1')).toBe('Node not found');
    });
    expect(onChange).toHaveBeenCalledTimes(1);

    // apply does nothing in instant mode.
    act(() => result.current.editor.apply());
    expect(onChange).toHaveBeenCalledTimes(1);

    act(() => result.current.editor.reset());
    expect(result.current.value).toBeUndefined();
    expect(result.current.editor.tree.children).toEqual([]);
  });

  it('keeps the ids of untouched nodes when the value changes from outside', () => {
    const { result, rerender, onChange } = renderEditor({
      $all: [{ kind: 'Component' }, { 'spec.type': 'service' }],
    });
    const before = result.current.editor.tree;
    expect(before.children.map(c => c.id)).toEqual(['n2', 'n3']);

    rerender({
      external: {
        $all: [
          { kind: 'API' },
          { 'spec.type': 'service' },
          { $any: [{ kind: 'A' }, { kind: 'B' }] },
        ],
      },
    });
    const after = result.current.editor.tree;
    expect(after.id).toBe(before.id);
    expect(after.children.map(c => c.id)).toEqual(['n2', 'n3', 'n4']);
    expect(after.children[0]).toMatchObject({ value: 'API' });
    const group = after.children[2];
    expect(group.kind === 'group' && group.children.map(c => c.id)).toEqual([
      'n5',
      'n6',
    ]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps changes until they are applied in manual mode', () => {
    const { result, onChange } = renderEditor(
      { kind: 'Component' },
      { applyMode: 'manual' },
    );
    expect(result.current.editor.isDirty).toBe(false);

    act(() => {
      result.current.editor.ops.setValue('n1', 'API');
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(result.current.editor.isDirty).toBe(true);

    act(() => result.current.editor.reset());
    expect(result.current.editor.tree.children[0]).toMatchObject({
      id: 'n1',
      value: 'Component',
    });
    expect(result.current.editor.isDirty).toBe(false);

    act(() => {
      result.current.editor.ops.setOperator('n1', 'isNot');
      result.current.editor.ops.wrapInGroup('n1', 'any');
    });
    act(() => result.current.editor.apply());
    expect(onChange).toHaveBeenCalledWith({ $not: { kind: 'Component' } });
    expect(result.current.editor.isDirty).toBe(false);
  });

  it('binds every operation', () => {
    const { result } = renderEditor({
      $all: [{ kind: 'Component' }, { $any: [{ a: 1 }, { b: 2 }] }],
    });
    const run = (fn: () => string | undefined) => {
      let reason: string | undefined;
      act(() => {
        reason = fn();
      });
      return reason;
    };
    const ops = () => result.current.editor.ops;
    expect(run(() => ops().addGroup('n1', 'any', 0))).toBeUndefined();
    expect(run(() => ops().move('n2', 'n3', 0))).toBeUndefined();
    expect(run(() => ops().duplicate('n2'))).toBeUndefined();
    expect(run(() => ops().unwrapGroup('n3'))).toBeUndefined();
    expect(run(() => ops().setConjunction('n1', 'any'))).toBeUndefined();
    expect(run(() => ops().toggleNegated('n1'))).toBeUndefined();
    expect(run(() => ops().replace('n2', { kind: 'API' }))).toBeUndefined();
    expect(result.current.value).toEqual({
      $not: {
        $any: [{ kind: 'API' }, { kind: 'Component' }, { a: 1 }, { b: 2 }],
      },
    });
  });
});
