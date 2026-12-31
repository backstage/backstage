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

import { useBUIMessages, metadataViewMessages } from '@internal/ui-messages';
import { isValidElement, type ReactNode } from 'react';
import { Box, Text } from '@backstage/ui';
import { RiCheckboxCircleLine, RiCloseCircleLine } from '@remixicon/react';
import clsx from 'clsx';
import type { MetadataViewProps } from './types';
import styles from './MetadataView.module.css';

function isScalar(value: unknown) {
  return value === null || typeof value !== 'object' || isValidElement(value);
}

function isGroup(value: unknown) {
  return !isScalar(value) && !(Array.isArray(value) && value.every(isScalar));
}

function renderLabel(title: string, bold: boolean) {
  return (
    <Text
      as="span"
      color={bold ? 'primary' : 'secondary'}
      weight={bold ? 'bold' : 'regular'}
    >
      {title}
    </Text>
  );
}

/**
 * Displays key-value pairs with a tree for nested objects and arrays.
 *
 * @public
 */
export function MetadataView(props: MetadataViewProps) {
  const messages = useBUIMessages(metadataViewMessages);
  const { data, formatKey = key => key, className } = props;

  function renderValue(
    value: unknown,
    ancestors: object[] = [data],
  ): ReactNode {
    if (value === null || value === undefined) {
      return (
        <Text as="span" color="secondary">
          {value === null ? 'null' : '—'}
        </Text>
      );
    }
    if (isValidElement(value)) {
      return value;
    }
    const inArray = Array.isArray(ancestors[ancestors.length - 1]);
    if (typeof value === 'object') {
      if (ancestors.includes(value)) {
        return <Text as="span">{messages.circular}</Text>;
      }
      if (Object.keys(value).length === 0) {
        return (
          <Text as="span" color="secondary">
            {Array.isArray(value) ? '[]' : '{}'}
          </Text>
        );
      }
      const parents = [...ancestors, value];
      if (Array.isArray(value)) {
        const chips = value.every(isScalar);
        return (
          <div role="list" className={chips ? styles.chips : styles.list}>
            {value.map((item, index) => (
              <div
                role="listitem"
                key={
                  isValidElement(item) && item.key !== null
                    ? `element-${item.key}`
                    : index
                }
              >
                {renderValue(item, parents)}
              </div>
            ))}
          </div>
        );
      }

      return (
        <div role="list" className={inArray ? styles.record : styles.list}>
          {Object.entries(value).map(([key, item]) => {
            const group = isGroup(item);
            return (
              <div
                role="listitem"
                key={key}
                className={group ? styles.branch : styles.field}
              >
                <span>{renderLabel(formatKey(key), group)}</span>
                {renderValue(item, parents)}
              </div>
            );
          })}
        </div>
      );
    }
    if (typeof value === 'boolean') {
      const Icon = value ? RiCheckboxCircleLine : RiCloseCircleLine;
      return (
        <span
          className={styles.boolean}
          role="img"
          aria-label={value ? messages.true : messages.false}
        >
          <Icon
            aria-hidden
            size={18}
            color={
              value
                ? 'var(--bui-positive-fg-subdued)'
                : 'var(--bui-negative-fg-subdued)'
            }
          />
        </span>
      );
    }
    return inArray ? (
      <code>{String(value)}</code>
    ) : (
      <Text as="span">{String(value)}</Text>
    );
  }

  return (
    <Box className={clsx(styles.root, className)} style={props.style}>
      <dl
        aria-label={props['aria-label']}
        aria-labelledby={props['aria-labelledby']}
      >
        {Object.entries(data).map(([key, value]) => {
          const title = formatKey(key);
          return (
            <div key={key}>
              <dt className={styles.title} hidden={!title}>
                {title && renderLabel(title, true)}
              </dt>
              <dd className={styles.value}>{renderValue(value)}</dd>
            </div>
          );
        })}
      </dl>
    </Box>
  );
}
