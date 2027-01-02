/*
 * Copyright 2023 The Backstage Authors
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

import { Text, Tooltip, TooltipTrigger } from '@backstage/ui';
import { Focusable } from 'react-aria-components';
import styles from './ResourceUtilization.module.css';
import { currentToDeclaredResourceToPerc } from '../../utils/resources';

/**
 * Context for Pod Metrics
 *
 * @public
 */
export interface ResourceUtilizationProps {
  compressed?: boolean;
  title: string;
  usage: number | string;
  total: number | string;
  totalFormatted: string;
}

function getUtilization(usage: number | string, total: number | string) {
  try {
    return currentToDeclaredResourceToPerc(usage, total);
  } catch (error) {
    // Invalid quantities can fail conversion to BigInt.
    if (error instanceof RangeError) {
      return NaN;
    }
    throw error;
  }
}

function getMeterColor(value: number) {
  if (value >= 100) {
    return 'var(--bui-fg-negative)';
  }
  if (value > 90 || value < 40) {
    return 'var(--bui-fg-warning)';
  }
  return 'var(--bui-fg-positive)';
}

/**
 * Displays resource usage relative to the declared total. The meter stops
 * at 100%, while the tooltip and label show the actual usage.
 *
 * @public
 */
export const ResourceUtilization = ({
  compressed = false,
  title,
  usage,
  total,
  totalFormatted,
}: ResourceUtilizationProps) => {
  const utilization = getUtilization(usage, total);
  const percent = Math.max(0, Math.min(100, utilization));
  const label = `${title}: ${totalFormatted}`;
  return (
    <div>
      <Text
        as="div"
        variant={compressed ? 'body-small' : 'body-medium'}
        weight={compressed ? 'regular' : 'bold'}
      >
        {label}
      </Text>
      {Number.isFinite(utilization) && (
        <TooltipTrigger>
          <Focusable>
            <div
              role="meter"
              aria-label={label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-valuetext={`${utilization}%`}
              className={styles.meter}
            >
              <div className={compressed ? styles.thin : styles.thick}>
                <div
                  className={styles.fill}
                  style={{
                    width: `${percent}%`,
                    backgroundColor: getMeterColor(percent),
                  }}
                />
              </div>
            </div>
          </Focusable>
          <Tooltip>{utilization}%</Tooltip>
        </TooltipTrigger>
      )}
      {!compressed && (
        <Text as="div" variant="body-small">
          usage: {Number.isFinite(utilization) ? `${utilization}%` : '—'}
        </Text>
      )}
    </div>
  );
};
