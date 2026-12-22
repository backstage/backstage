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

import { resolve } from 'node:path';
import { API } from 'typescript/async';
import { createFileSystemLayer } from 'typescript/fs';
import { generateTypeScriptReport } from './generateTypeScriptReport';

describe('generateTypeScriptReport', () => {
  it('follows local references, preserves aliases and stops at external imports', async () => {
    const api = new API();
    const dir = resolve(__dirname, 'fixtures');
    const file = resolve(dir, 'index.d.ts');
    try {
      const snapshot = await api.createSnapshot({
        fileSystem: createFileSystemLayer([
          [
            file,
            "export { make, make as alias, type Extension } from './a'; export * from './b';",
          ],
          [
            resolve(dir, 'a.d.ts'),
            `
            import { Options as External } from 'external';
            import type Default from 'library';
            import * as lib from 'library';
            import * as local from './local';
            /** @ignore */
            interface Helper { value: External; child?: Helper; run: typeof lib.run; result: Default; nested: local.Nested }
            interface Options { data: Helper }
            /** @public */
            export declare function make(options: Options): string;
            declare const unused: number;
            export type { Feature as Extension } from 'features';
          `,
          ],
          [
            resolve(dir, 'local.d.ts'),
            '/** @ignore */ export type Nested = 1 | 2;',
          ],
          [
            resolve(dir, 'b.d.ts'),
            `
            /** @public */
            export declare class Options {
              private constructor();
              private hidden;
              /** @deprecated Use another method. */
              run(): void;
            }
          `,
          ],
        ]),
        createPrograms: [
          { rootFiles: [file], compilerOptions: { types: [], noLib: true } },
        ],
      });
      try {
        const { text, warnings } = await generateTypeScriptReport(
          snapshot.operation.createdPrograms[0],
          file,
          dir,
          'example',
          'index',
        );
        expect(text).toContain('export { make as alias }');
        expect(text).toContain(
          'export function make(options: Options_2): string',
        );
        expect(text).toContain('interface Options_2');
        expect(text).toContain('child?: Helper');
        expect(text).toContain("value: import('external').Options");
        expect(text).toContain('data: Helper');
        expect(text).toContain('private constructor();');
        expect(text).toContain("run: typeof import('library').run");
        expect(text).toContain("result: import('library').default");
        expect(text).toContain(
          "export type { Feature as Extension } from 'features'",
        );
        expect(text).toContain('type Nested = 1 | 2');
        expect(text).not.toMatch(/^import /m);
        expect(text).toContain('@deprecated');
        expect(text).not.toMatch(/hidden|unused|Use another/);
        expect(warnings).toEqual(['Missing export for Options_2']);
      } finally {
        await snapshot.dispose();
      }
    } finally {
      await api.close();
    }
  });

  it('follows wildcard barrels and retains type-only and referenced namespaces', async () => {
    const api = new API();
    const dir = resolve(__dirname, 'fixtures/pkg');
    const file = resolve(dir, 'index.d.ts');
    try {
      const snapshot = await api.createSnapshot({
        fileSystem: createFileSystemLayer([
          [
            file,
            `
            export type * from 'types';
            export * from './barrel';
            export interface Override { local: true }
            export type * as Models from './models';
            export * as Values from './values';
            import * as local from './local';
            export type Local = typeof local;
            export type Other = typeof import('./other');
          `,
          ],
          [
            resolve(dir, 'barrel.d.ts'),
            "export * from 'library'; export * from './index';",
          ],
          [
            resolve(dir, '../node_modules/types/index.d.ts'),
            'export interface External {}',
          ],
          [
            resolve(dir, '../node_modules/library/index.d.ts'),
            'export interface Override { external: true } export const x: number;',
          ],
          [resolve(dir, 'models.d.ts'), 'export class Model {}'],
          [resolve(dir, 'values.d.ts'), 'export class Value {}'],
          [resolve(dir, 'local.d.ts'), 'export const item: 42;'],
          [resolve(dir, 'other.d.ts'), 'export function read(): string;'],
        ]),
        createPrograms: [
          { rootFiles: [file], compilerOptions: { types: [], noLib: true } },
        ],
      });
      try {
        const { text } = await generateTypeScriptReport(
          snapshot.operation.createdPrograms[0],
          file,
          dir,
          'example',
          'index',
        );
        expect(text).toContain("export type * from 'types'");
        expect(text).toContain("export * from 'library'");
        expect(text).toContain('local: true');
        expect(text).not.toContain('external: true');
        expect(text).toContain('export type { Models }');
        expect(text).not.toContain('export namespace Models');
        expect(text).toContain('export namespace Values');
        expect(text).toContain('namespace local');
        expect(text).toContain('local_item: 42');
        expect(text).toContain('typeof other');
        expect(text).toContain('other_read(): string');
      } finally {
        await snapshot.dispose();
      }
    } finally {
      await api.close();
    }
  });
});
