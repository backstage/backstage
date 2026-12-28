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

import { ConfigReader } from '@backstage/config';
import { readPlaceholderConfig } from './readPlaceholderConfig';

describe('readPlaceholderConfig', () => {
  it('returns secure defaults when catalog.placeholders is omitted', () => {
    expect(readPlaceholderConfig(new ConfigReader({}))).toEqual({
      crossRepositoryAccess: 'same-repository',
      allow: [],
    });
  });

  it('reads crossRepositoryAccess and allow rules with paths, sources, and keys', () => {
    const config = new ConfigReader({
      catalog: {
        placeholders: {
          crossRepositoryAccess: 'same-integration',
          allow: [
            {
              host: 'assets.example.com',
            },
            {
              host: 'gitlab.example.com',
              paths: ['/org-b/shared-templates/'],
              sources: [
                {
                  host: 'gitlab.example.com',
                  paths: ['/org-a/'],
                },
                {
                  host: 'internal.example.com',
                },
              ],
              keys: ['yaml', 'text'],
            },
          ],
        },
      },
    });

    expect(readPlaceholderConfig(config)).toEqual({
      crossRepositoryAccess: 'same-integration',
      allow: [
        {
          host: 'assets.example.com',
        },
        {
          host: 'gitlab.example.com',
          paths: ['/org-b/shared-templates/'],
          sources: [
            {
              host: 'gitlab.example.com',
              paths: ['/org-a/'],
            },
            {
              host: 'internal.example.com',
            },
          ],
          keys: ['yaml', 'text'],
        },
      ],
    });
  });

  it('supports any crossRepositoryAccess mode', () => {
    expect(
      readPlaceholderConfig(
        new ConfigReader({
          catalog: {
            placeholders: {
              crossRepositoryAccess: 'any',
            },
          },
        }),
      ),
    ).toEqual({
      crossRepositoryAccess: 'any',
      allow: [],
    });
  });

  it.each(['invalid-mode', 'all'])(
    'rejects invalid catalog.placeholders.crossRepositoryAccess value %p',
    invalidMode => {
      const config = new ConfigReader({
        catalog: {
          placeholders: {
            crossRepositoryAccess: invalidMode,
          },
        },
      });

      expect(() => readPlaceholderConfig(config)).toThrow(
        `Invalid catalog.placeholders.crossRepositoryAccess '${invalidMode}', expected one of: same-repository, same-integration, any`,
      );
    },
  );

  it('rejects empty string catalog.placeholders.crossRepositoryAccess', () => {
    const config = new ConfigReader({
      catalog: {
        placeholders: {
          crossRepositoryAccess: '',
        },
      },
    });

    expect(() => readPlaceholderConfig(config)).toThrow(
      /got empty-string, wanted string/,
    );
  });
});
