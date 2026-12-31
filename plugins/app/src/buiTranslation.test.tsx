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

import { fireEvent, screen } from '@testing-library/react';
import { renderTestApp } from '@backstage/frontend-test-utils';
import {
  AppRootElementBlueprint,
  appLanguageApiRef,
  createFrontendModule,
  createTranslationMessages,
  createTranslationResource,
  useApi,
} from '@backstage/frontend-plugin-api';
import { TranslationBlueprint } from '@backstage/plugin-app-react';
import { PasswordField } from '@backstage/ui';
import { buiTranslationRef, useBuiTranslation } from './buiTranslation';

function Fields() {
  const language = useApi(appLanguageApiRef);
  const translate = useBuiTranslation();
  return (
    <>
      <PasswordField label="Password" />
      <button onClick={() => language.setLanguage('sv')}>Swedish</button>
      <div>{translate('newComponent.futureKey', 'New default')}</div>
    </>
  );
}

it('loads BUI overrides on language change and falls back for unknown and untranslated keys', async () => {
  renderTestApp({
    features: [
      createFrontendModule({
        pluginId: 'app',
        extensions: [
          AppRootElementBlueprint.make({
            name: 'fields',
            params: { element: <Fields /> },
          }),
          TranslationBlueprint.make({
            name: 'bui',
            params: {
              resource: createTranslationResource({
                ref: buiTranslationRef,
                translations: {
                  sv: async () => ({
                    default: createTranslationMessages({
                      ref: buiTranslationRef,
                      messages: { 'passwordField.showValue': 'Visa lösenord' },
                    }),
                  }),
                },
              }),
            },
          }),
        ],
      }),
    ],
    config: {
      app: {
        baseUrl: 'http://localhost:3000',
        extensions: [
          {
            'api:app/app-language': {
              config: {
                availableLanguages: ['en', 'sv'],
                defaultLanguage: 'en',
              },
            },
          },
        ],
      },
    },
  });
  expect(
    await screen.findByRole('button', { name: 'Show value' }),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Swedish' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Visa lösenord' }));
  expect(
    await screen.findByRole('button', { name: 'Hide value' }),
  ).toBeInTheDocument();
  expect(screen.getByText('New default')).toBeInTheDocument();
});
