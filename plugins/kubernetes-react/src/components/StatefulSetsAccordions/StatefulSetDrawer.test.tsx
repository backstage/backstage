/*
 * Copyright 2020 The Backstage Authors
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

import * as statefulsets from '../../__fixtures__/2-statefulsets.json';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import { StatefulSetDrawer } from './StatefulSetDrawer';
import { kubernetesClusterLinkFormatterApiRef } from '../../api';

describe('StatefulSetDrawer', () => {
  it('should render statefulset drawer', async () => {
    const { getByText, getAllByText } = await renderInTestApp(
      <TestApiProvider apis={[[kubernetesClusterLinkFormatterApiRef, {}]]}>
        <StatefulSetDrawer
          statefulset={(statefulsets as any).statefulsets[0]}
          expanded
        />
        ,
      </TestApiProvider>,
    );

    expect(getAllByText('dice-roller')).toHaveLength(4);
    expect(getByText('StatefulSet')).toBeInTheDocument();
    expect(getByText('YAML')).toBeInTheDocument();
    expect(getByText('type')).toBeInTheDocument();
    expect(getByText('RollingUpdate')).toBeInTheDocument();
    expect(getByText('rollingUpdate')).toBeInTheDocument();
    expect(getByText('maxSurge')).toBeInTheDocument();
    expect(getByText('maxUnavailable')).toBeInTheDocument();
    expect(getAllByText('25%')).toHaveLength(2);
    expect(getByText('podManagementPolicy')).toBeInTheDocument();
    expect(getByText('Parallel')).toBeInTheDocument();
    expect(getByText('serviceName')).toBeInTheDocument();
    expect(getByText('selector')).toBeInTheDocument();
    expect(getByText('matchLabels')).toBeInTheDocument();
    expect(getByText('app')).toBeInTheDocument();
    expect(getByText('revisionHistoryLimit')).toBeInTheDocument();
    expect(getByText('10')).toBeInTheDocument();
    expect(getByText('namespace: default')).toBeInTheDocument();
  });

  it('should render statefulset drawer without namespace', async () => {
    const statefulset = (statefulsets as any).statefulsets[0];
    const { queryByText } = await renderInTestApp(
      <TestApiProvider apis={[[kubernetesClusterLinkFormatterApiRef, {}]]}>
        <StatefulSetDrawer
          statefulset={{
            ...statefulset,
            metadata: { ...statefulset.metadata, namespace: undefined },
          }}
          expanded
        />
        ,
      </TestApiProvider>,
    );

    expect(queryByText('namespace: default')).not.toBeInTheDocument();
  });
});
