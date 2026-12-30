'use client';

import {
  Grid,
  GridItem,
} from '../../../../../packages/ui/src/components/Grid/Grid';
import { DecorativeBox } from '@/components/DecorativeBox';

export const Default = () => {
  return (
    <Grid columns="3" gap="4">
      <DecorativeBox />
      <DecorativeBox />
      <DecorativeBox />
      <DecorativeBox />
      <DecorativeBox />
      <DecorativeBox />
    </Grid>
  );
};

export const ResponsiveExample = () => {
  return (
    <Grid columns={{ initial: '2', md: '4' }} gap="4">
      <DecorativeBox>1</DecorativeBox>
      <DecorativeBox>2</DecorativeBox>
      <DecorativeBox>3</DecorativeBox>
      <DecorativeBox>4</DecorativeBox>
    </Grid>
  );
};

export const GridItemExample = () => {
  return (
    <Grid columns="4" gap="4">
      <GridItem colSpan="2">
        <DecorativeBox>Spans 2 columns</DecorativeBox>
      </GridItem>
      <DecorativeBox>1 column</DecorativeBox>
      <DecorativeBox>1 column</DecorativeBox>
    </Grid>
  );
};
