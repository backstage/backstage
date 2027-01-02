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

import { screen } from '@testing-library/react';
import { TestApiProvider, renderInTestApp } from '@backstage/test-utils';
import {
  FeatureFlag,
  FeatureFlagsApi,
  featureFlagsApiRef,
} from '@backstage/core-plugin-api';
import { createTranslationRef } from '@backstage/frontend-plugin-api';
import { UserSettingsFeatureFlags } from './UserSettingsFeatureFlags';

const translationRef = createTranslationRef({
  id: 'test',
  messages: { flags: { translated: 'Translated description' } },
});

describe('UserSettingsFeatureFlags', () => {
  it('should render plain, translated and missing descriptions', async () => {
    const flags: FeatureFlag[] = [
      { name: 'no-description', pluginId: 'first' },
      {
        name: 'plain-description',
        pluginId: 'second',
        description: 'Plain description',
      },
      {
        name: 'translated-description',
        pluginId: 'third',
        description: 'Untranslated fallback',
        descriptionTranslation: translationRef('flags.translated'),
      },
    ];
    const featureFlagsApi: FeatureFlagsApi = {
      registerFlag: jest.fn(),
      getRegisteredFlags: () => flags,
      isActive: () => false,
      save: jest.fn(),
    };

    await renderInTestApp(
      <TestApiProvider apis={[[featureFlagsApiRef, featureFlagsApi]]}>
        <UserSettingsFeatureFlags />
      </TestApiProvider>,
    );

    expect(
      await screen.findByText('Translated description'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Untranslated fallback')).not.toBeInTheDocument();
    expect(screen.getByText('translated-description')).toBeInTheDocument();

    expect(screen.getByText('plain-description')).toBeInTheDocument();
    expect(screen.getByText('Plain description')).toBeInTheDocument();

    expect(screen.getByText('no-description')).toBeInTheDocument();
    expect(screen.getByText('Registered in first plugin')).toBeInTheDocument();
  });
});
