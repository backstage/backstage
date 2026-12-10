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
import { getMkdocsSourceLayout } from './mkdocsSourceLayout';

describe('getMkdocsSourceLayout', () => {
  const inputDir = createMockDirectory();

  it('reads docs_dir and matches what exclude_docs and draft_docs leave out', async () => {
    inputDir.setContent({
      'mkdocs.yml': [
        'site_name: Test',
        'docs_dir: content',
        'exclude_docs: |',
        '  secret/',
        '  *.draft.md',
        '  !keep.draft.md',
        '  !/templates/keep.md',
        'draft_docs: |',
        '  drafts/',
        // A negation in draft_docs must not re-include an excluded file
        '  !secret/page.md',
      ].join('\n'),
    });

    const layout = await getMkdocsSourceLayout(inputDir.path);
    const isExcluded = layout.isExcluded!;

    expect(layout.docsDir).toBe('content');
    expect(isExcluded('index.md')).toBe(false);
    expect(isExcluded('nested/page.md')).toBe(false);
    expect(isExcluded('keep.draft.md')).toBe(false);
    expect(isExcluded('guide.draft.md')).toBe(true);
    expect(isExcluded('nested/guide.draft.md')).toBe(true);
    expect(isExcluded('secret/page.md')).toBe(true);
    expect(isExcluded('drafts/wip.md')).toBe(true);
    // templates/ is excluded by default, at the root of the docs only. As in
    // gitignore, a negation can't re-include a file inside an excluded
    // directory, so fewer files are stored rather than more.
    expect(isExcluded('templates/base.html')).toBe(true);
    expect(isExcluded('templates/keep.md')).toBe(true);
    expect(isExcluded('nested/templates/page.md')).toBe(false);
  });

  it('defaults to the docs directory, and exclude_docs can re-include templates/', async () => {
    inputDir.setContent({
      'mkdocs.yaml': 'site_name: Test\nexclude_docs: |\n  !/templates/\n',
    });
    const layout = await getMkdocsSourceLayout(inputDir.path);
    expect(layout.docsDir).toBe('docs');
    expect(layout.isExcluded!('templates/base.html')).toBe(false);

    inputDir.setContent({});
    const fallback = await getMkdocsSourceLayout(inputDir.path);
    expect(fallback.docsDir).toBe('docs');
    expect(fallback.isExcluded!('templates/base.html')).toBe(true);
  });
});
