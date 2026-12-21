import type { ChangelogProps } from '../types';

export const changelog_0_20_1: ChangelogProps[] = [
  {
    components: [],
    version: '0.20.1',
    prs: ['37290'],
    description: `Fixed column titles in \`Table\` being truncated unnecessarily. The sort indicator of sortable columns now only takes up space while the column header is hovered, focused via keyboard, or actively sorted, so titles that fit the column stay fully visible.`,

    commitSha: '5ff6b8a',
  },
  {
    components: ['table'],
    version: '0.20.1',
    prs: ['35323'],
    description: `Added support for resizing BUI table columns with a pointer or keyboard through the new \`isResizable\` column option.

  When composing a table from primitives, wrap \`TableRoot\` in the exported \`ResizableTableContainer\` to use resizable columns.`,

    commitSha: '3e7b88d',
  },
  {
    components: ['popover'],
    version: '0.20.1',
    prs: ['36795'],
    description: `Added \`PreviewTrigger\` for interactive popovers that open on hover, keyboard focus, or long press, with configurable opening and closing delays.`,

    commitSha: 'e553e0b',
  },
  {
    components: ['separator'],
    version: '0.20.1',
    prs: ['37288'],
    description: `Added a \`Separator\` component that draws a thin line between content. Use it horizontally between stacked sections, or vertically between items placed side by side. It accepts margin utility props for spacing and is announced as a separator by assistive technologies.

  \`\`\`tsx
  import { Flex, Separator, Text } from '@backstage/ui';

  <Flex direction="column">
    <Text>Overview</Text>
    <Separator my="4" />
    <Text>Details</Text>
  </Flex>;
  \`\`\``,

    commitSha: '1c341a3',
  },
];
