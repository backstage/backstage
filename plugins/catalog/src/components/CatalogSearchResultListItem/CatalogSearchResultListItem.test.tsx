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

import { renderInTestApp } from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import { CatalogSearchResultListItem } from './CatalogSearchResultListItem';

const result = {
  type: 'software-catalog',
  title: 'auth-service',
  text: 'Handles authentication',
  location:
    'https://backstage.example.com/catalog/default/Component/auth-service',
  kind: 'component',
  lifecycle: 'production',
  owner: 'team-a',
};

describe('<CatalogSearchResultListItem />', () => {
  it('renders matched fields as chips with highlighted excerpts', async () => {
    const { container } = await renderInTestApp(
      <CatalogSearchResultListItem
        rank={1}
        result={result}
        highlight={{
          preTag: '<mark>',
          postTag: '</mark>',
          fields: {
            title: '<mark>auth</mark>-service',
            tags: '<mark>auth</mark>',
            'annotations.github.com/project-slug':
              'jetbrains/<mark>auth</mark>-service',
            'links.url': 'https://<mark>auth</mark>.jetbrains.com',
            'authorization.resourceRef': 'component:default/<mark>auth</mark>',
            'annotations.backstage.io/edit-url': '<mark>auth</mark>-url',
            'labels.backstage.io/managed-by-location': '<mark>auth</mark>-loc',
            'links.url.keyword': 'https://<mark>auth</mark>.jetbrains.com',
          },
        }}
      />,
    );

    expect(container.querySelectorAll('.MuiChip-outlined').length).toBe(3);
    expect(container.textContent).toContain('tag: auth');
    expect(container.textContent).toContain(
      'github.com/project-slug: jetbrains/auth-service',
    );
    expect(container.textContent).toContain('link: https://auth.jetbrains.com');

    expect(container.textContent).not.toContain('resourceRef');
    expect(container.textContent).not.toContain('edit-url');
    expect(container.textContent).not.toContain('managed-by-location');
  });

  it('does not render match chips for fields displayed elsewhere', async () => {
    const { container } = await renderInTestApp(
      <CatalogSearchResultListItem
        rank={1}
        result={result}
        highlight={{
          preTag: '<mark>',
          postTag: '</mark>',
          fields: {
            title: '<mark>auth</mark>-service',
            text: 'Handles <mark>auth</mark>',
            kind: 'component',
          },
        }}
      />,
    );

    expect(container.querySelectorAll('.MuiChip-outlined').length).toBe(0);
  });

  it('renders without highlight', async () => {
    const { container } = await renderInTestApp(
      <CatalogSearchResultListItem rank={1} result={result} />,
    );

    expect(screen.getByText('auth-service')).toBeInTheDocument();
    expect(container.querySelectorAll('.MuiChip-outlined').length).toBe(0);
  });
});
