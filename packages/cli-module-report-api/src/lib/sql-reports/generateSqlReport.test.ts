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

import { generateSqlReport } from './generateSqlReport';

it('sorts SQL identifiers in English even when the default locale is Czech', () => {
  // Czech sorts "ch" after "h". Simulate that default for unqualified comparisons.
  const compare = String.prototype.localeCompare;
  const spy = jest
    .spyOn(String.prototype, 'localeCompare')
    .mockImplementation(function (
      this: string,
      other,
      locales = 'cs',
      options,
    ) {
      return compare.call(this, other, locales, options);
    });

  try {
    const report = generateSqlReport({
      reportName: 'notifications',
      schemaInfo: {
        tables: {},
        functions: {},
        sequences: {
          enabled: { name: 'enabled', type: 'integer' },
          channel: { name: 'channel', type: 'integer' },
        },
      },
    });

    expect(report).toContain('- `channel` (integer)\n- `enabled` (integer)');
  } finally {
    spy.mockRestore();
  }
});
