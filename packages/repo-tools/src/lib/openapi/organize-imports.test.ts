/*
 * Copyright 2025 The Backstage Authors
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

import { createMockDirectory } from '@backstage/backend-test-utils';
import fs from 'node:fs';
import { createImportOrganizer } from './organize-imports';

describe('organizeImportsInDirectory', () => {
  const mockDir = createMockDirectory();

  const content = `import { A } from './A';
import { B } from './B';
import { Unused } from './Unused';
import { A } from './A';

export type X = A | B;
`;

  it('removes duplicate and unused imports in nested directories', () => {
    mockDir.setContent({
      'index.ts': content,
      'apis/Api.server.ts': content,
      'notes.md': content,
    });

    const organizeImportsInDirectory = createImportOrganizer();
    organizeImportsInDirectory(mockDir.path);

    for (const file of ['index.ts', 'apis/Api.server.ts']) {
      const result = fs.readFileSync(mockDir.resolve(file), 'utf8');
      expect(result).toContain("import { A } from './A';");
      expect(result).toContain("import { B } from './B';");
      expect(result).not.toContain('Unused');
      expect(result.split("from './A'")).toHaveLength(2);
      expect(result).toContain('export type X = A | B;');
    }
    expect(fs.readFileSync(mockDir.resolve('notes.md'), 'utf8')).toBe(content);
  });
});
