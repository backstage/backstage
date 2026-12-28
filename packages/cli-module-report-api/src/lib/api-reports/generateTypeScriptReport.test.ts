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

import { createMockDirectory } from '@backstage/backend-test-utils';
import { createDeclarations } from './declarations';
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
            import legacy = require('legacy');
            import * as lib from 'library';
            import * as local from './local';
            /** @ignore */
            interface Helper { config: legacy.Config; value: External; child?: Helper; run: typeof lib.run; result: Default; nested: local.Nested }
            interface Detail { id: string }
            interface Options { data: Helper; detail: Detail }
            /** @public */
            export declare function make(options: Options): Helper;
            declare const unused: number;
            export type { Feature as Extension } from 'features';
          `,
          ],
          [resolve(dir, 'local.d.ts'), 'export type Nested = 1 | 2;'],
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
          'export function make(options: Options_2): Helper',
        );
        expect(text).toContain('interface Options_2');
        expect(text).toContain('child?: Helper');
        expect(text).toContain("value: import('external').Options");
        expect(text).toContain("config: import('legacy').Config");
        expect(text).toContain('data: Helper');
        expect(text).toContain('private constructor();');
        expect(text).toContain("run: typeof import('library').run");
        expect(text).toContain("result: import('library').default");
        expect(text).toContain(
          "export type { Feature as Extension } from 'features'",
        );
        expect(text).toContain('// Not exported\ntype Nested = 1 | 2');
        expect(text).toContain('// Not exported\ninterface Detail');
        expect(text).toContain('// Not exported\ninterface Helper');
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

  it('keeps default re-exports stable when class names overlap', async () => {
    const api = new API();
    const dir = resolve(__dirname, 'fixtures/defaults');
    const file = resolve(dir, 'index.d.ts');
    const extra = resolve(dir, 'extra.d.ts');
    try {
      const snapshot = await api.createSnapshot({
        fileSystem: createFileSystemLayer([
          [
            file,
            `
            export { default as Shared, default as Alias } from './first';
            export { default as Other } from './second';
            export type { default as Model } from './anonymous';
          `,
          ],
          [
            extra,
            `
            export { default as Earlier } from './third';
            export * from './index';
          `,
          ],
          [
            resolve(dir, 'first.d.ts'),
            '/** @public */ export default class Shared { first(): Shared }',
          ],
          [
            resolve(dir, 'second.d.ts'),
            '/** @public */ export default class Shared { second(): Shared }',
          ],
          [
            resolve(dir, 'third.d.ts'),
            '/** @public */ export default class Shared {}',
          ],
          [
            resolve(dir, 'anonymous.d.ts'),
            '/** @public */ export default class {}',
          ],
        ]),
        createPrograms: [
          {
            rootFiles: [file, extra],
            compilerOptions: { types: [], noLib: true },
          },
        ],
      });
      try {
        for (const entry of [file, extra]) {
          const { text, warnings } = await generateTypeScriptReport(
            snapshot.operation.createdPrograms[0],
            entry,
            dir,
            'example',
            'index',
          );
          expect(warnings).toEqual([]);
          expect(text).toContain('export class Shared');
          expect(text).toContain('first(): Shared');
          expect(text).toContain('export { Shared as Alias }');
          expect(text).toContain('export class Other');
          expect(text).toContain('second(): Other');
          expect(text).toContain('export type { Model }');
          expect(text).not.toMatch(/_default|export class Model/);
          expect(text.includes('export class Earlier')).toBe(entry === extra);
        }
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
            export type * from './models';
            export { Shared } from './models';
            export * from './also';
            export { FromBarrel as PublicName } from './external';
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
          [
            resolve(dir, 'models.d.ts'),
            'export class Model {} export class Shared {} export class Both {}',
          ],
          [resolve(dir, 'also.d.ts'), "export { Both } from './models';"],
          [resolve(dir, 'external.d.ts'), "export * from 'dependency';"],
          [
            resolve(dir, '../node_modules/dependency/index.d.ts'),
            'export interface FromBarrel { hidden: true }',
          ],
          [
            resolve(dir, 'values.d.ts'),
            "export * as Nested from './nested'; export class Value {} export type { Model } from './models'; export { FromBarrel } from './external';",
          ],
          [
            resolve(dir, 'nested.d.ts'),
            "export * as Parent from './values'; export const count: 7;",
          ],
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
          // Windows callers pass a native path while TS uses forward slashes.
          dir.replaceAll('/', '\\'),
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
        expect(text).toContain('Values_Nested as Nested');
        expect(text).toContain('Values_Nested_count: 7');
        expect(text).toContain('Values as Parent');
        expect(text).not.toContain('export class Model');
        expect(text).toContain('export type { Model }');
        expect(text).toContain('export class Shared');
        expect(text).toContain('export class Both');
        expect(text).toContain(
          "export { FromBarrel as PublicName } from 'dependency'",
        );
        expect(text).toContain("export { FromBarrel } from 'dependency'");
        expect(text).toContain('type Model');
        expect(text).not.toContain('hidden: true');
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

  const project = createMockDirectory();
  it('retains handwritten declaration entries and qualified local import types', async () => {
    project.setContent({
      'src/index.d.ts': `
        export interface Models {}
        export type Item = import('./helper').Models.Item;
        export type Get = typeof import('./helper').Models.get;
      `,
      'src/helper.d.ts': `
        export namespace Models {
          interface Item { id: string }
          function get(): Item;
        }
      `,
    });
    const api = new API();
    try {
      jest
        .spyOn(api, 'parseConfigFile')
        .mockResolvedValue(await api.parseCommandLine(['--noLib']));
      const source = project.resolve('src/index.d.ts');
      const packages = [{ dir: project.path, entries: [{ source }] }];
      const { snapshot, declaration, outDir } = await createDeclarations(
        api,
        project.path,
        packages,
        packages,
      );
      try {
        const { text } = await generateTypeScriptReport(
          snapshot.operation.createdPrograms[0],
          declaration(source),
          outDir,
          'example',
          'index',
        );
        expect(text).toContain('namespace Models_2');
        expect(text).toContain('type Item = Models_2.Item');
        expect(text).toContain('type Get = typeof Models_2.get');
        expect(text).not.toContain('./helper');
      } finally {
        await snapshot.dispose();
      }
    } finally {
      await api.close();
    }
  });
});
