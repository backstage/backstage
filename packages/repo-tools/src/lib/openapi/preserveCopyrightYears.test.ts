/*
 * Copyright 2027 The Backstage Authors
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
import { preserveCopyrightYears } from './preserveCopyrightYears';

const header = (year: string) =>
  `/*\n * Copyright ${year} The Backstage Authors\n */\n`;

describe('preserveCopyrightYears', () => {
  const mockDir = createMockDirectory();

  it('removes header placeholders and restores copyright years', async () => {
    mockDir.setContent({
      'index.ts': `${header('2024')}export * from './generated';\n`,
      'generated/a.ts': `${header('2025')}\nexport const a = 1;\n`,
      'generated/b.ts': `${header('2025')}export const b = 1;\n`,
      'generated/removed.ts': `${header('2025')}export {};\n`,
      'generated/code.ts': `${header('2025')}export const copyright2025 = 1;\n`,
      'generated/doc.ts': `${header(
        '2025',
      )}/**\n * Copyright 2025 data\n */\nexport type Doc = {};\n`,
      'generated/data.json': '{"year": 2025}',
    });

    const restore = await preserveCopyrightYears(mockDir.path);

    mockDir.setContent({
      'index.ts': `${header('2027')}export * from './generated';\n`,
      'generated/a.ts': `${header('2027')}\n//\nexport const a = 1;\n`,
      'generated/b.ts': `${header('2027')}export const b = 2;\n`,
      'generated/code.ts': `${header('2027')}export const copyright2027 = 1;\n`,
      'generated/new.ts': `${header('2027')}\n//\nexport const n = 1;\n`,
      'generated/doc.ts': `${header(
        '2027',
      )}/**\n * Copyright 2027 data\n */\nexport type Doc = {};\n`,
      'generated/data.json': '{"year": 2027}',
    });

    await restore();

    expect(mockDir.content()).toEqual({
      'index.ts': `${header('2024')}export * from './generated';\n`,
      generated: {
        'a.ts': `${header('2025')}\nexport const a = 1;\n`,
        'b.ts': `${header('2027')}export const b = 2;\n`,
        'code.ts': `${header('2027')}export const copyright2027 = 1;\n`,
        'doc.ts': `${header(
          '2027',
        )}/**\n * Copyright 2027 data\n */\nexport type Doc = {};\n`,
        'new.ts': `${header('2027')}\nexport const n = 1;\n`,
        'data.json': '{"year": 2027}',
      },
    });
  });

  it('supports other header formats', async () => {
    const unstarred = (year: string) =>
      `/*\n  (c) ${year} Someone\n*/\nexport const a = 1;\n`;
    const lines = (year: string) =>
      `// © ${year} Someone\n//\n// Licensed\nexport const b = 1;\n`;
    mockDir.setContent({ 'a.ts': unstarred('2025'), 'b.ts': lines('2025') });

    const restore = await preserveCopyrightYears(mockDir.path);
    mockDir.setContent({ 'a.ts': unstarred('2027'), 'b.ts': lines('2027') });
    await restore();

    expect(mockDir.content()).toEqual({
      'a.ts': unstarred('2025'),
      'b.ts': lines('2025'),
    });
  });

  it('does nothing for a missing directory', async () => {
    const restore = await preserveCopyrightYears(`${mockDir.path}/missing`);
    await expect(restore()).resolves.toBeUndefined();
  });
});
