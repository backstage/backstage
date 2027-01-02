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
import { Flex, Text } from '@backstage/ui';

import { currentToDeclaredResourceToPerc } from '../../utils/resources';
import styles from './ResourceUtilization.module.css';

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

const getLevel = (percent: number) => {
  if (percent >= 100) {
    return 'danger';
  }
  return percent > 90 || percent < 40 ? 'warning' : 'success';
};

/**
 * Context for Pod Metrics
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
  const utilization = currentToDeclaredResourceToPerc(usage, total);
  const percent = Math.min(utilization, 100);
  return (
    <Flex direction="column" gap="0">
      <Text
        as="p"
        variant={compressed ? 'body-small' : 'body-medium'}
        weight={compressed ? 'regular' : 'bold'}
      >{`${title}: ${totalFormatted}`}</Text>
      <div>
        {!isNaN(percent) && (
          <div
            role="meter"
            aria-label={title}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            title={`${percent}%`}
            className={`${styles.track} ${compressed ? styles.compressed : ''}`}
          >
            <div
              className={`${styles.bar} ${styles[getLevel(percent)]}`}
              style={{ width: `${percent}%` }}
            />
          </div>
        )}
        {!compressed && (
          <Text variant="body-small">usage: {`${utilization}%`}</Text>
        )}
      </div>
    </Flex>
  );
};
