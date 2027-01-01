export const gridUsageSnippet = `import { Grid } from '@backstage/ui';

<Grid columns="3" gap="4">
  <div>Item 1</div>
  <div>Item 2</div>
  <div>Item 3</div>
</Grid>`;

export const defaultSnippet = `<Grid columns="3" gap="4">
  <DecorativeBox />
  <DecorativeBox />
  <DecorativeBox />
  <DecorativeBox />
  <DecorativeBox />
  <DecorativeBox />
</Grid>`;

export const gridResponsiveSnippet = `<Grid columns={{ initial: '2', md: '4' }} gap="4">
  <DecorativeBox>1</DecorativeBox>
  <DecorativeBox>2</DecorativeBox>
  <DecorativeBox>3</DecorativeBox>
  <DecorativeBox>4</DecorativeBox>
</Grid>`;

export const gridItemSnippet = `import { Grid, GridItem } from '@backstage/ui';

<Grid columns="4" gap="4">
  <GridItem colSpan="2">
    <DecorativeBox>Spans 2 columns</DecorativeBox>
  </GridItem>
  <DecorativeBox>1 column</DecorativeBox>
  <DecorativeBox>1 column</DecorativeBox>
</Grid>`;
