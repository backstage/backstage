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
import preview from '../../../../../.storybook/preview';
import { Grid, GridItem } from './Grid';
import type { GridItemProps } from './types';
import { Box } from '../Box/Box';
import { Flex } from '../Flex';

const meta = preview.meta({
  title: 'Backstage UI/Grid',
  component: Grid,
  args: { children: null },
});

const FakeBox = () => (
  <Box
    style={{
      background: '#eaf2fd',
      borderRadius: '4px',
      boxShadow: '0 0 0 1px #2563eb',
      height: '64px',
      backgroundImage:
        'url("data:image/svg+xml,%3Csvg%20width%3D%226%22%20height%3D%226%22%20viewBox%3D%220%200%206%206%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22%232563eb%22%20fill-opacity%3D%220.3%22%20fill-rule%3D%22evenodd%22%3E%3Cpath%20d%3D%22M5%200h1L0%206V5zM6%205v1H5z%22/%3E%3C/g%3E%3C/svg%3E")',
    }}
    children={null}
  />
);

export const Default = meta.story({
  args: {
    children: (
      <>
        <FakeBox />
        <FakeBox />
        <FakeBox />
      </>
    ),
  },
});

export const LargeGap = meta.story({
  args: {
    ...Default.input.args,
    gap: '64px',
  },
});

export const ColumnSizes = meta.story({
  args: {
    columns: '12',
  },
  render: args => (
    <Flex gap="4" direction="column">
      {Array.from({ length: 11 }, (_, i) => (
        <Grid {...args} key={i}>
          <GridItem colSpan={String(i + 1) as GridItemProps['colSpan']}>
            <FakeBox />
          </GridItem>
          <GridItem colSpan={String(11 - i) as GridItemProps['colSpan']}>
            <FakeBox />
          </GridItem>
        </Grid>
      ))}
    </Flex>
  ),
});

export const RowAndColumns = meta.story({
  args: {
    columns: '12',
  },
  render: args => (
    <Grid {...args} columns="3">
      <GridItem colSpan="1" rowSpan="2">
        <Box
          style={{
            height: '100%',
            background: '#eaf2fd',
            borderRadius: '4px',
            boxShadow: '0 0 0 1px #2563eb',
            backgroundImage:
              'url("data:image/svg+xml,%3Csvg%20width%3D%226%22%20height%3D%226%22%20viewBox%3D%220%200%206%206%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22%232563eb%22%20fill-opacity%3D%220.3%22%20fill-rule%3D%22evenodd%22%3E%3Cpath%20d%3D%22M5%200h1L0%206V5zM6%205v1H5z%22/%3E%3C/g%3E%3C/svg%3E")',
          }}
          children={null}
        />
      </GridItem>
      <GridItem colSpan="2">
        <FakeBox />
      </GridItem>
      <GridItem colSpan="2">
        <FakeBox />
      </GridItem>
    </Grid>
  ),
});

export const Backgrounds = meta.story({
  args: { px: '6', py: '4' },
  render: args => (
    <Flex direction="column">
      <Flex style={{ flexWrap: 'wrap' }}>
        <Grid {...args} bg="neutral">
          Neutral (level 1)
        </Grid>
        <Box bg="neutral">
          <Grid {...args} bg="neutral">
            Neutral (level 2)
          </Grid>
        </Box>
        <Box bg="neutral">
          <Box bg="neutral">
            <Grid {...args} bg="neutral">
              Neutral (level 3)
            </Grid>
          </Box>
        </Box>
        <Grid {...args} bg="danger">
          Danger
        </Grid>
        <Grid {...args} bg="warning">
          Warning
        </Grid>
        <Grid {...args} bg="success">
          Success
        </Grid>
      </Flex>
      <Flex style={{ flexWrap: 'wrap' }}>
        <Grid {...args}>
          <GridItem bg="neutral" style={{ padding: '4px' }}>
            Neutral (level 1)
          </GridItem>
        </Grid>
        <Box bg="neutral">
          <Grid {...args}>
            <GridItem bg="neutral" style={{ padding: '4px' }}>
              Neutral (level 2)
            </GridItem>
          </Grid>
        </Box>
        <Box bg="neutral">
          <Box bg="neutral">
            <Grid {...args}>
              <GridItem bg="neutral" style={{ padding: '4px' }}>
                Neutral (level 3)
              </GridItem>
            </Grid>
          </Box>
        </Box>
        <Grid {...args}>
          <GridItem bg="danger" style={{ padding: '4px' }}>
            Danger
          </GridItem>
        </Grid>
        <Grid {...args}>
          <GridItem bg="warning" style={{ padding: '4px' }}>
            Warning
          </GridItem>
        </Grid>
        <Grid {...args}>
          <GridItem bg="success" style={{ padding: '4px' }}>
            Success
          </GridItem>
        </Grid>
      </Flex>
    </Flex>
  ),
});

export const BgNeutral = meta.story({
  args: { px: '6', py: '4', columns: '2', gap: '4' },
  render: args => (
    <Flex direction="column">
      <div style={{ maxWidth: '600px', marginBottom: '16px' }}>
        Grid is a layout primitive and is transparent to the bg system by
        default. Only an explicit bg prop establishes a new bg level. Nested
        grids without a bg prop inherit the parent context unchanged.
      </div>
      <Grid {...args} bg="neutral">
        <GridItem>Neutral 1 (Grid)</GridItem>
        <GridItem>
          <Grid {...args} bg="neutral">
            <GridItem>Nested: neutral-2 (auto-incremented)</GridItem>
            <GridItem>Nested: neutral-2 (auto-incremented)</GridItem>
          </Grid>
        </GridItem>
      </Grid>
    </Flex>
  ),
});
