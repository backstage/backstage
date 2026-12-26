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

import { resolve as resolvePath } from 'node:path';
import {
  createTranslationProject,
  extractTranslationRefsFromSourceFile,
  selectPreferredTranslationRefs,
  TranslationRefInfo,
} from './extractTranslations';

describe('extractTranslations', () => {
  it('extracts translation refs from the org plugin', () => {
    const project = createTranslationProject(
      resolvePath(__dirname, '../../../../tsconfig.json'),
    );

    const sourceFile = project.addSourceFileAtPath(
      resolvePath(__dirname, '../../../..', 'plugins/org/src/alpha.tsx'),
    );

    const refs = extractTranslationRefsFromSourceFile(
      sourceFile,
      '@backstage/plugin-org',
      './alpha',
    );

    expect(refs).toHaveLength(1);
    expect(refs[0]).toMatchObject({
      id: 'org',
      packageName: '@backstage/plugin-org',
      exportPath: './alpha',
      exportName: 'orgTranslationRef',
    });

    expect(refs[0].messages).toBeDefined();
    expect(Object.keys(refs[0].messages)).not.toHaveLength(0);

    // Verify some well-known keys exist without pinning exact wording
    expect(refs[0].messages).toHaveProperty(['groupProfileCard.groupNotFound']);
    expect(refs[0].messages).toHaveProperty(['membersListCard.title']);

    // Verify interpolation placeholders are preserved
    expect(refs[0].messages['membersListCard.title']).toContain(
      '{{groupName}}',
    );
  });

  it('ignores non-TranslationRef exports', () => {
    const project = createTranslationProject(
      resolvePath(__dirname, '../../../../tsconfig.json'),
    );

    // The main entry of org plugin exports components and a translation ref;
    // only the translation ref should be extracted.
    const sourceFile = project.addSourceFileAtPath(
      resolvePath(__dirname, '../../../..', 'plugins/org/src/index.ts'),
    );

    const refs = extractTranslationRefsFromSourceFile(
      sourceFile,
      '@backstage/plugin-org',
      '.',
    );

    expect(refs).toHaveLength(1);
    expect(refs[0]).toMatchObject({
      id: 'org',
      packageName: '@backstage/plugin-org',
      exportPath: '.',
      exportName: 'orgTranslationRef',
    });
  });

  it('extracts from the test fixtures translation ref', () => {
    const project = createTranslationProject(
      resolvePath(__dirname, '../../../../tsconfig.json'),
    );

    const sourceFile = project.addSourceFileAtPath(
      resolvePath(
        __dirname,
        '../../../..',
        'packages/frontend-plugin-api/src/translation/__fixtures__/refs.ts',
      ),
    );

    const refs = extractTranslationRefsFromSourceFile(
      sourceFile,
      '@backstage/frontend-plugin-api',
      '.',
    );

    expect(refs).toHaveLength(2);

    const counting = refs.find(r => r.id === 'counting');
    expect(counting).toMatchObject({
      messages: {
        one: 'one',
        two: 'two',
        three: 'three',
      },
    });

    const fruits = refs.find(r => r.id === 'fruits');
    expect(fruits).toMatchObject({
      messages: {
        apple: 'apple',
        orange: 'orange',
      },
    });
  });
});

describe('selectPreferredTranslationRefs', () => {
  const ref = (
    id: string,
    exportPath: string,
    packageName = `@backstage/plugin-${id}`,
  ): TranslationRefInfo => ({
    id,
    packageName,
    exportPath,
    exportName: `${id}TranslationRef`,
    messages: { title: `${id} title` },
  });

  it('keeps one ref per id and prefers the stable export over alpha', () => {
    const selected = selectPreferredTranslationRefs([
      // Exported from both entry points, stable first
      ref('org', '.'),
      ref('org', './alpha'),
      // Exported from both entry points, alpha first
      ref('search', './alpha'),
      ref('search', '.'),
      // Only available from alpha
      ref('catalog', './alpha'),
      // Any other subpath is preferred over alpha, but not over the main entry
      ref('scaffolder', './alpha'),
      ref('scaffolder', './beta'),
      ref('techdocs', './beta'),
      ref('techdocs', '.'),
      ref('techdocs', './alpha'),
    ]);

    expect(selected.map(r => ({ id: r.id, exportPath: r.exportPath }))).toEqual(
      [
        { id: 'org', exportPath: '.' },
        { id: 'search', exportPath: '.' },
        { id: 'catalog', exportPath: './alpha' },
        { id: 'scaffolder', exportPath: './beta' },
        { id: 'techdocs', exportPath: '.' },
      ],
    );
    expect(selected[0]).toEqual(ref('org', '.'));

    expect(selectPreferredTranslationRefs([])).toEqual([]);
  });

  it('keeps the last ref when the same id has equally preferred exports', () => {
    expect(
      selectPreferredTranslationRefs([
        ref('shared', './alpha', '@backstage/plugin-a'),
        ref('shared', './alpha', '@backstage/plugin-b'),
        ref('other', '.', '@backstage/plugin-a'),
        ref('other', '.', '@backstage/plugin-b'),
      ]).map(r => r.packageName),
    ).toEqual(['@backstage/plugin-b', '@backstage/plugin-b']);
  });
});
