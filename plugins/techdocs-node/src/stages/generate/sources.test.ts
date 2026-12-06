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

import fs from 'fs-extra';
import path from 'node:path';
import {
  createMockDirectory,
  mockServices,
} from '@backstage/backend-test-utils';
import { createSourceExcludeMatcher, preserveTechDocsSources } from './sources';

describe('preserveTechDocsSources', () => {
  const inputDir = createMockDirectory();
  const outputDir = createMockDirectory();
  const logger = mockServices.logger.mock();

  beforeEach(() => {
    jest.clearAllMocks();
    outputDir.setContent({
      'index.html': '<html />',
      _sources: { 'stale.md': 'from an earlier run' },
      'techdocs_metadata.json': JSON.stringify({
        engine: 'zensical',
        files: ['index.html', path.join('_sources', 'stale.md')],
      }),
    });
  });

  function readManifest() {
    return fs.readJsonSync(outputDir.resolve('_sources/manifest.json'));
  }

  it('stores the docs the site publishes, and leaves out what it excludes', async () => {
    inputDir.setContent({
      'mkdocs.yml': 'site_name: Test',
      'README.md': '# Readme',
      'CONTRIBUTING.md': '# Contributing',
      'manifest.json': '{}',
      '.env': 'TOKEN=1',
      docs: {
        'index.md': '# Index',
        'image.png': 'png',
        'guide.draft.md': 'tmp',
        'keep.draft.md': 'tmp',
        '.env': 'TOKEN=1',
        '.hidden': { 'page.md': 'hidden' },
        templates: { 'base.html': 'template' },
        secret: { 'page.md': 'secret', 'public.md': 'public' },
        drafts: { 'wip.md': 'draft' },
        node_modules: { 'pkg.js': 'js' },
        build: { 'out.md': 'build' },
        nested: { 'page.md': '# Nested', 'cache.pyc': 'pyc' },
      },
    });
    fs.symlinkSync(
      inputDir.resolve('README.md'),
      inputDir.resolve('docs/link.md'),
    );

    await preserveTechDocsSources({
      inputDir: inputDir.path,
      outputDir: outputDir.path,
      logger,
      excludes: ['*.png', 'build'],
      // Stands in for an engine that leaves out secret/ (except
      // secret/public.md), drafts/, and *.draft.md files (except
      // keep.draft.md)
      isDocsExcluded: relPath =>
        (/^(secret|drafts)\//.test(relPath) &&
          relPath !== 'secret/public.md') ||
        (relPath.endsWith('.draft.md') && relPath !== 'keep.draft.md'),
      additionalFiles: [
        'README.md',
        'CONTRIBUTING.md',
        'docs/index.md',
        'docs/secret/page.md',
        'docs/drafts/wip.md',
        'docs',
        'manifest.json',
        '.env',
        '../outside.md',
        'missing.md',
      ],
      etag: 'abc123',
    });

    const expectedFiles = [
      'CONTRIBUTING.md',
      'README.md',
      'docs/index.md',
      'docs/keep.draft.md',
      'docs/nested/page.md',
      'docs/secret/public.md',
      'docs/templates/base.html',
    ];
    expect(readManifest()).toEqual({
      generatedAt: expect.any(Number),
      engine: 'zensical',
      docsDir: 'docs',
      etag: 'abc123',
      files: expectedFiles,
    });
    expect(outputDir.content({ path: '_sources' })).toEqual({
      'CONTRIBUTING.md': '# Contributing',
      'README.md': '# Readme',
      'manifest.json': expect.any(String),
      docs: {
        'index.md': '# Index',
        'keep.draft.md': 'tmp',
        nested: { 'page.md': '# Nested' },
        secret: { 'public.md': 'public' },
        templates: { 'base.html': 'template' },
      },
    });
    expect(
      fs.readJsonSync(outputDir.resolve('techdocs_metadata.json')).files,
    ).toEqual([
      'index.html',
      ...[...expectedFiles, 'manifest.json'].map(f =>
        path.join('_sources', ...f.split('/')),
      ),
    ]);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining("'docs': only regular files are supported"),
    );
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining("'manifest.json': the name is reserved"),
    );
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining("'../outside.md': path resolves outside"),
    );
  });

  it('uses a custom docs directory, keeps nested additional file paths, and defaults to README.md', async () => {
    inputDir.setContent({
      'README.md': '# Readme',
      content: { 'index.md': '# Index', 'README.md': '# Content readme' },
    });

    await preserveTechDocsSources({
      inputDir: inputDir.path,
      outputDir: outputDir.path,
      logger,
      engine: 'mkdocs',
      docsDir: 'content',
    });
    expect(readManifest()).toEqual(
      expect.objectContaining({
        engine: 'mkdocs',
        docsDir: 'content',
        files: ['README.md', 'content/README.md', 'content/index.md'],
      }),
    );

    // A hidden docs directory is stored, and an additional file reached
    // through a symbolic link is not
    inputDir.setContent({
      '.docs': { 'index.md': '# Index' },
      shared: { 'NOTES.md': '# Notes' },
    });
    fs.symlinkSync(inputDir.resolve('shared'), inputDir.resolve('linked'));
    await preserveTechDocsSources({
      inputDir: inputDir.path,
      outputDir: outputDir.path,
      logger,
      docsDir: '.docs',
      additionalFiles: ['shared/NOTES.md', 'linked/NOTES.md'],
    });
    expect(readManifest().files).toEqual(['.docs/index.md', 'shared/NOTES.md']);

    // Configured excludes still apply to the docs directory itself
    await preserveTechDocsSources({
      inputDir: inputDir.path,
      outputDir: outputDir.path,
      logger,
      docsDir: '.docs',
      excludes: ['.docs'],
      additionalFiles: [],
    });
    expect(readManifest().files).toEqual([]);
    inputDir.setContent({
      'README.md': '# Readme',
      content: { 'index.md': '# Index', 'README.md': '# Content readme' },
    });

    // README.md can be suppressed through the excludes
    await fs.remove(outputDir.resolve('_sources'));
    await preserveTechDocsSources({
      inputDir: inputDir.path,
      outputDir: outputDir.path,
      logger,
      docsDir: 'content',
      excludes: ['/README.md'],
    });
    expect(readManifest().files).toEqual([
      'content/README.md',
      'content/index.md',
    ]);
  });

  it('skips storage when the docs directory is the input directory or passes through a symbolic link', async () => {
    inputDir.setContent({ 'index.md': '# Index' });
    // Sources from an earlier run are removed from the metadata too
    outputDir.setContent({
      _sources: { 'index.md': 'from an earlier run' },
      'techdocs_metadata.json': JSON.stringify({
        files: ['index.html', path.join('_sources', 'index.md')],
      }),
    });

    await preserveTechDocsSources({
      inputDir: inputDir.path,
      outputDir: outputDir.path,
      logger,
      docsDir: '.',
    });

    expect(fs.existsSync(outputDir.resolve('_sources'))).toBe(false);
    expect(
      fs.readJsonSync(outputDir.resolve('techdocs_metadata.json')).files,
    ).toEqual(['index.html']);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('docs_dir resolves to the input directory'),
    );

    // Both a symlinked docs directory and a symlinked parent are skipped
    for (const docsDir of ['docs', 'linked/docs']) {
      inputDir.setContent({
        private: { 'notes.md': 'private', docs: { 'index.md': '# Index' } },
      });
      fs.symlinkSync(inputDir.resolve('private'), inputDir.resolve('linked'));
      fs.symlinkSync(
        inputDir.resolve('private/docs'),
        inputDir.resolve('docs'),
      );
      logger.warn.mockClear();

      await preserveTechDocsSources({
        inputDir: inputDir.path,
        outputDir: outputDir.path,
        logger,
        docsDir,
        additionalFiles: [],
      });

      expect(fs.existsSync(outputDir.resolve('_sources'))).toBe(false);
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('docs_dir passes through a symbolic link'),
      );
    }

    // A symlinked input directory is followed, but links inside it are not
    inputDir.setContent({
      real: { docs: { 'index.md': '# Index' }, 'secret.md': 'secret' },
    });
    fs.symlinkSync(inputDir.resolve('real'), inputDir.resolve('root'));
    fs.symlinkSync(
      inputDir.resolve('real/secret.md'),
      inputDir.resolve('real/docs/secret.md'),
    );

    await preserveTechDocsSources({
      inputDir: inputDir.resolve('root'),
      outputDir: outputDir.path,
      logger,
      additionalFiles: [],
    });

    expect(readManifest().files).toEqual(['docs/index.md']);
  });
});

describe('createSourceExcludeMatcher', () => {
  it('matches built-in and configured patterns at any depth, including parents', () => {
    const isExcluded = createSourceExcludeMatcher([
      '*.png',
      'build',
      'docs/private/**',
      '/README.md',
    ]);

    expect(isExcluded('docs/index.md')).toBe(false);
    expect(isExcluded('docs/a/b/c.md')).toBe(false);
    expect(isExcluded('.git/config')).toBe(true);
    expect(isExcluded('docs/.env')).toBe(true);
    expect(isExcluded('docs/node_modules/x.js')).toBe(true);
    expect(isExcluded('docs/x/__pycache__')).toBe(true);
    expect(isExcluded('docs/a.pyc')).toBe(true);
    expect(isExcluded('docs/img/a.png')).toBe(true);
    expect(isExcluded('docs/build/out.md')).toBe(true);
    expect(isExcluded('docs/private/notes.md')).toBe(true);
    expect(isExcluded('docs/public/notes.md')).toBe(false);
    expect(isExcluded('README.md')).toBe(true);
    expect(isExcluded('docs/README.md')).toBe(false);
  });
});
