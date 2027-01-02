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
  ComponentType,
  createContext,
  ReactNode,
  useContext,
  useMemo,
} from 'react';
import { FilterPredicateEditorState } from '../hooks';
import { FilterPredicateEditorMode, FilterPredicateEditorSlots } from './types';

/**
 * Renders a filter inside a condition, for operators whose value is itself a
 * predicate. The builder provides itself here so the value editors can render
 * it without importing it, which would make an import cycle.
 */
export type NestedFilterEditor = ComponentType<{
  editor: FilterPredicateEditorState;
  label: string;
}>;

interface EditorViewContextValue {
  editor: FilterPredicateEditorState;
  slots: FilterPredicateEditorSlots;
  NestedEditor?: NestedFilterEditor;
  announce(message: string): void;
  onRequestMode?(mode: FilterPredicateEditorMode): void;
}

const EditorViewContext = createContext<EditorViewContextValue | undefined>(
  undefined,
);

export function EditorViewProvider(props: {
  editor: FilterPredicateEditorState;
  slots?: FilterPredicateEditorSlots;
  onAnnounce?(message: string): void;
  onRequestMode?(mode: FilterPredicateEditorMode): void;
  NestedEditor?: NestedFilterEditor;
  children: ReactNode;
}) {
  const { editor, slots, onAnnounce, onRequestMode, NestedEditor, children } =
    props;
  const value = useMemo(
    () => ({
      editor,
      slots: slots ?? {},
      announce: (message: string) => onAnnounce?.(message),
      onRequestMode,
      NestedEditor,
    }),
    [editor, slots, onAnnounce, onRequestMode, NestedEditor],
  );
  return (
    <EditorViewContext.Provider value={value}>
      {children}
    </EditorViewContext.Provider>
  );
}

export function useEditorView(): EditorViewContextValue {
  const value = useContext(EditorViewContext);
  if (!value) {
    throw new Error('Filter editor views must be rendered by an editor');
  }
  return value;
}

/** The nested editor, if rendered inside an editor that provides one. */
export function useNestedEditor(): NestedFilterEditor | undefined {
  return useContext(EditorViewContext)?.NestedEditor;
}
