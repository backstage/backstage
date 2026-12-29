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

import { forwardRef, isValidElement, type ReactNode } from 'react';
import { Text } from '@backstage/ui';
import { RiCheckboxCircleLine, RiCloseCircleLine } from '@remixicon/react';
import { dump } from 'js-yaml';
import startCase from 'lodash/startCase';
import { createClassName } from '../../createClassName';
import { StructuredMetadataTableDefinition } from './definition';
import type { StructuredMetadataTableProps } from './types';
import styles from './StructuredMetadataTable.module.css';

const getClassName = createClassName(
  StructuredMetadataTableDefinition.classNames,
  styles,
);

function containsElement(
  value: unknown,
  seen = new WeakSet<object>(),
): boolean {
  if (isValidElement(value)) {
    return true;
  }
  if (value === null || typeof value !== 'object' || seen.has(value)) {
    return false;
  }
  seen.add(value);
  return Object.values(value).some(item => containsElement(item, seen));
}

function formatYaml(value: object) {
  if (containsElement(value)) {
    return undefined;
  }
  try {
    return dump(value);
  } catch {
    // YAML cannot represent every value, such as a bigint.
    return undefined;
  }
}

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
 * Displays key-value pairs with an expanded tree or YAML for structured values.
 *
 * @public
 */
export const StructuredMetadataTable = forwardRef<
  HTMLTableElement,
  StructuredMetadataTableProps
>((props, ref) => {
  const { metadata, dense = true, options, className, ...restProps } = props;
  const titleFormat = options?.titleFormat ?? startCase;

  function renderValue(value: unknown, ancestors: object[] = []): ReactNode {
    if (value === null || value === undefined || isValidElement(value)) {
      return value;
    }
    const inArray = Array.isArray(ancestors[ancestors.length - 1]);
    if (typeof value === 'object') {
      if (ancestors.includes(value)) {
        return <Text as="span">[Circular]</Text>;
      }
      if (ancestors.length === 0 && options?.nestedValuesAsYaml) {
        const yaml = formatYaml(value);
        if (yaml !== undefined) {
          return (
            <pre className={getClassName('yaml')}>
              <code>{yaml}</code>
            </pre>
          );
        }
      }
      const parents = [...ancestors, value];
      if (Array.isArray(value)) {
        const chips = value.every(isScalar);
        return (
          <ul className={getClassName(chips ? 'chips' : 'list')}>
            {value.map((item, index) => (
              <li key={index}>{renderValue(item, parents)}</li>
            ))}
          </ul>
        );
      }

      return (
        <ul className={getClassName(inArray ? 'record' : 'list')}>
          {Object.entries(value).map(([key, item]) => {
            const group = isGroup(item);
            return (
              <li
                key={key}
                className={getClassName(group ? 'branch' : 'field')}
              >
                <span>{renderLabel(titleFormat(key), group)}</span>
                {renderValue(item, parents)}
              </li>
            );
          })}
        </ul>
      );
    }
    if (typeof value === 'boolean') {
      const Icon = value ? RiCheckboxCircleLine : RiCloseCircleLine;
      return (
        <span
          className={getClassName('boolean')}
          role="img"
          aria-label={String(value)}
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
    <table
      ref={ref}
      className={getClassName('root', className)}
      data-dense={dense}
      {...restProps}
    >
      <tbody>
        {Object.entries(metadata).map(([key, value]) => {
          const title = titleFormat(key);
          return (
            <tr key={key}>
              {title && (
                <th className={getClassName('title')} scope="row">
                  {renderLabel(title, true)}
                </th>
              )}
              <td className={getClassName('value')} colSpan={title ? 1 : 2}>
                {renderValue(value)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
});
