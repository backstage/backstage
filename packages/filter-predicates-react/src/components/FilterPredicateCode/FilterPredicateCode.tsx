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

import { ReactNode, useEffect, useId, useRef, useState } from 'react';
import {
  FilterPredicate,
  parseFilterPredicate,
} from '@backstage/filter-predicates';
import { Button, Text, TextAreaField } from '@backstage/ui';
import styles from './FilterPredicateCode.module.css';

/**
 * Props for {@link FilterPredicateCode}.
 *
 * @public
 */
export interface FilterPredicateCodeProps {
  /** The current filter, or undefined for no filter. */
  value: FilterPredicate | undefined;
  /** Called with a valid filter when the text is committed, or undefined when the text is cleared. */
  onChange(value: FilterPredicate | undefined): void;
  /** The label of the text area. */
  label: string;
  /** Help text shown with the text area, before the hint on how to apply changes. */
  description?: string;
  /** More actions shown next to the Apply button. */
  actions?: ReactNode;
}

const isMac = () =>
  typeof window !== 'undefined' &&
  /Mac|iPhone|iPad/.test(window.navigator.userAgent);

/** Whether the text differs from the applied filter, ignoring formatting. */
function hasChanges(text: string, value: FilterPredicate | undefined) {
  if (text.trim() === '') {
    return value !== undefined;
  }
  try {
    return JSON.stringify(JSON.parse(text)) !== JSON.stringify(value);
  } catch {
    return true;
  }
}

const format = (value: FilterPredicate | undefined) =>
  value === undefined ? '' : JSON.stringify(value, null, 2);

function errorMessage(error: unknown) {
  if (error instanceof SyntaxError) {
    return `Not valid JSON: ${error.message}`;
  }
  return `Not a valid filter: ${
    error instanceof Error ? error.message : String(error)
  }`;
}

/**
 * Edits a filter as JSON. Changes are checked and applied when the field
 * loses focus, with Cmd+Enter or Ctrl+Enter, or with the Apply button.
 *
 * @public
 */
export function FilterPredicateCode(props: FilterPredicateCodeProps) {
  const { value, onChange, label, description, actions } = props;
  const errorId = useId();
  const textAreaRef = useRef<HTMLDivElement>(null);
  const applyRef = useRef<HTMLButtonElement>(null);
  const hint = `Press ${
    isMac() ? 'Cmd' : 'Ctrl'
  }+Enter or select Apply to update the filter.`;
  const [text, setText] = useState(() => format(value));
  const [error, setError] = useState<string>();
  const lastValueRef = useRef(format(value));
  const changed = hasChanges(text, value);

  // Show changes made elsewhere, unless the user has text that doesn't parse.
  useEffect(() => {
    const formatted = format(value);
    if (formatted !== lastValueRef.current) {
      lastValueRef.current = formatted;
      if (!error) {
        setText(formatted);
      }
    }
  }, [value, error]);

  const commit = () => {
    if (text.trim() === '') {
      setError(undefined);
      if (value !== undefined) {
        onChange(undefined);
      }
      return;
    }
    let next: FilterPredicate;
    try {
      next = parseFilterPredicate(JSON.parse(text));
    } catch (e) {
      setError(errorMessage(e));
      return;
    }
    setError(undefined);
    if (JSON.stringify(next) !== JSON.stringify(value)) {
      onChange(next);
    }
  };

  return (
    <div className={styles.root}>
      <TextAreaField
        ref={textAreaRef}
        label={label}
        description={description ? `${description} ${hint}` : hint}
        rows={8}
        value={text}
        onChange={setText}
        onBlur={e => {
          // The Apply button applies the change itself. Applying here first
          // would disable the button before the click lands.
          if (e.relatedTarget !== applyRef.current) {
            commit();
          }
        }}
        onKeyDown={e => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            commit();
          }
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={styles.textArea}
      />
      {error && (
        <Text id={errorId} variant="body-small" color="danger" role="alert">
          {error}
        </Text>
      )}
      <div className={styles.actions}>
        <Button
          ref={applyRef}
          size="small"
          variant="tertiary"
          isDisabled={!changed}
          onPress={() => {
            commit();
            // The button turns disabled once applied, so keep focus in the
            // text area rather than losing it.
            textAreaRef.current?.querySelector('textarea')?.focus();
          }}
        >
          Apply
        </Button>
        {actions}
      </div>
    </div>
  );
}
