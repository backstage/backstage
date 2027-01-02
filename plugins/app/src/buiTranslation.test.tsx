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

import { createDeferred } from '@backstage/types';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { mockApis, renderTestApp } from '@backstage/frontend-test-utils';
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
      <button onClick={() => language.setLanguage('en')}>English</button>
      <button onClick={() => language.setLanguage('fr')}>French</button>
      <button onClick={() => language.setLanguage('pl')}>Polish</button>
      <div>{translate('newComponent.futureKey', 'New default')}</div>
    </>
  );
}

afterEach(() => {
  localStorage.removeItem('language');
});

function renderFields(defaultLanguage: string, pending?: Promise<void>) {
  // The translations CLI reads literal English templates from the ref type.
  const ref = buiTranslationRef satisfies {
    T: {
      'passwordField.showValue': 'Show value';
      'tablePagination.items_one': '{{count}} item';
      'tablePagination.items_other': '{{count}} items';
    };
  };
  const errorApi = mockApis.error.mock();
  renderTestApp({
    apis: [errorApi],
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
                ref,
                translations: {
                  fr: async () => {
                    throw new Error('Failed to download French messages');
                  },
                  pl: async () => {
                    await pending;
                    return {
                      default: createTranslationMessages({
                        ref,
                        messages: {
                          'passwordField.showValue': 'Pokaż hasło',
                          'tablePagination.items_one': '{{count}} wynik',
                          'tablePagination.items_few': '{{count}} wyniki',
                          'tablePagination.items_many': '{{count}} wyników',
                          'tablePagination.range':
                            'Łącznie {{total}}, wyniki {{from}}–{{to}}',
                        },
                      }),
                    };
                  },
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
                availableLanguages: ['en', 'pl', 'fr'],
                defaultLanguage,
              },
            },
          },
        ],
      },
    },
  });
  return errorApi;
}

it('renders English defaults while the initial BUI resource loads', async () => {
  const pending = createDeferred<void>();
  renderFields('pl', pending);
  expect(
    await screen.findByRole('button', { name: 'Show value' }),
  ).toBeInTheDocument();
  expect(screen.getByText('2 items')).toBeInTheDocument();
  pending.resolve();
  expect(
    await screen.findByRole('button', { name: 'Pokaż hasło' }),
  ).toBeInTheDocument();
  expect(screen.getByText('2 wyniki')).toBeInTheDocument();
});

it('loads BUI overrides on language change and falls back for unknown and untranslated keys', async () => {
  renderFields('en');
  expect(
    await screen.findByRole('button', { name: 'Show value' }),
  ).toBeInTheDocument();
  expect(screen.getByText('1 item')).toBeInTheDocument();
  expect(screen.getByText('2 items')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Polish' }));
  expect(await screen.findByText('1 wynik')).toBeInTheDocument();
  expect(screen.getByText('2 wyniki')).toBeInTheDocument();
  expect(screen.getByText('5 wyników')).toBeInTheDocument();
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

it.each(['en', 'pl'])(
  'recovers from a failed BUI download on language change (initial language %s)',
  async initialLanguage => {
    const errorApi = renderFields(initialLanguage);
    if (initialLanguage === 'pl') {
      // Cache Polish so switching back won't emit a new translation snapshot.
      await screen.findByText('2 wyniki');
      fireEvent.click(screen.getByRole('button', { name: 'English' }));
    }
    expect(await screen.findByText('2 items')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'French' }));
    await waitFor(() =>
      expect(errorApi.post).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "Failed to load translation resource 'bui'",
        }),
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Polish' }));
    expect(await screen.findByText('2 wyniki')).toBeInTheDocument();
  },
);

it('accepts raw JSON containing only the exported English keys', () => {
  // The CLI exports only the keys whose defaults are string literals.
  type Messages = typeof buiTranslationRef.T;
  type ExportedMessages = {
    [Key in keyof Messages as string extends Messages[Key]
      ? never
      : Key]: string;
  };
  const load = jest.fn<Promise<{ default: ExportedMessages }>, []>();
  const resource = createTranslationResource({
    ref: buiTranslationRef,
    translations: { en: load },
  });
  expect(resource.id).toBe('bui');
});
