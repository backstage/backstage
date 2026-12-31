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
import { PasswordField, TablePagination } from '@backstage/ui';
import { buiTranslationRef, useBuiTranslation } from './buiTranslation';

function Fields() {
  const language = useApi(appLanguageApiRef);
  const translate = useBuiTranslation();
  const pagination = {
    pageSize: 1,
    pageSizeOptions: [],
    hasNextPage: false,
    hasPreviousPage: false,
    onNextPage: jest.fn(),
    onPreviousPage: jest.fn(),
  };
  return (
    <>
      <PasswordField label="Password" />
      {[1, 2, 5].map(total => (
        <TablePagination key={total} {...pagination} totalCount={total} />
      ))}
      <TablePagination
        {...pagination}
        offset={2}
        pageSize={2}
        totalCount={7}
        pageSizeOptions={[2]}
      />
      <button onClick={() => language.setLanguage('pl')}>Polish</button>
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
                  pl: async () => ({
                    default: createTranslationMessages({
                      ref: buiTranslationRef,
                      messages: {
                        'passwordField.showValue': 'Pokaż hasło',
                        'tablePagination.items_one': '{{count}} element',
                        'tablePagination.items_few': '{{count}} elementy',
                        'tablePagination.items_many': '{{count}} elementów',
                        'tablePagination.range':
                          'Łącznie {{total}}, wyniki {{from}}–{{to}}',
                      },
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
                availableLanguages: ['en', 'pl'],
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
  expect(screen.getByText('1 item')).toBeInTheDocument();
  expect(screen.getByText('2 items')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Polish' }));
  expect(await screen.findByText('1 element')).toBeInTheDocument();
  expect(screen.getByText('2 elementy')).toBeInTheDocument();
  expect(screen.getByText('5 elementów')).toBeInTheDocument();
  expect(screen.getByText('Łącznie 7, wyniki 3–4')).toBeInTheDocument();
  // No Polish page size translation was installed.
  expect(
    screen.getByRole('button', { name: /Select table page size/ }),
  ).toHaveTextContent('Show 2 results');
  fireEvent.click(await screen.findByRole('button', { name: 'Pokaż hasło' }));
  expect(
    await screen.findByRole('button', { name: 'Hide value' }),
  ).toBeInTheDocument();
  expect(screen.getByText('New default')).toBeInTheDocument();
});
