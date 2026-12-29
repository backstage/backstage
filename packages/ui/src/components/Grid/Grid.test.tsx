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

import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { Grid, GridItem } from './index';

describe('Grid', () => {
  it('preserves the original components and forwards refs', () => {
    expect(Grid.Root).toBe(Grid);
    expect(Grid.Item).toBe(GridItem);

    const root = createRef<HTMLDivElement>();
    const item = createRef<HTMLDivElement>();
    render(
      <Grid ref={root} columns="2">
        <GridItem ref={item} colSpan="2">
          Content
        </GridItem>
      </Grid>,
    );

    expect(item.current).toBe(screen.getByText('Content'));
    expect(root.current).toBe(item.current?.parentElement);
  });
});
