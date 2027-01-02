interface Page {
  title: string;
  slug: string;
  packageName?:
    | '@backstage/ui'
    | '@backstage/ui-devx'
    | '@backstage/ui-log-viewer';
  status?: 'alpha' | 'beta' | 'stable' | 'deprecated' | 'inProgress' | 'new';
}

export const components: Page[] = [
  {
    title: 'Accordion',
    slug: 'accordion',
  },
  {
    title: 'Alert',
    slug: 'alert',
  },
  {
    title: 'Avatar',
    slug: 'avatar',
  },
  {
    title: 'Badge',
    slug: 'badge',
  },
  {
    title: 'Box',
    slug: 'box',
  },
  {
    title: 'Button',
    slug: 'button',
  },
  {
    title: 'ButtonIcon',
    slug: 'button-icon',
  },
  {
    title: 'ButtonLink',
    slug: 'button-link',
  },
  {
    title: 'Card',
    slug: 'card',
  },
  {
    title: 'Checkbox',
    slug: 'checkbox',
  },
  {
    title: 'CheckboxGroup',
    slug: 'checkbox-group',
  },
  {
    title: 'Combobox',
    slug: 'combobox',
    status: 'new',
  },
  {
    title: 'Container',
    slug: 'container',
  },
  {
    title: 'CopyTextButton',
    slug: 'copy-text-button',
    packageName: '@backstage/ui-devx',
    status: 'new',
  },
  {
    title: 'DatePicker',
    slug: 'date-picker',
  },
  {
    title: 'DateRangePicker',
    slug: 'date-range-picker',
  },
  {
    title: 'Dialog',
    slug: 'dialog',
  },
  {
    title: 'EmptyState',
    slug: 'empty-state',
    packageName: '@backstage/ui-devx',
    status: 'new',
  },
  {
    title: 'ErrorPanel',
    slug: 'error-panel',
    packageName: '@backstage/ui-devx',
    status: 'new',
  },
  {
    title: 'Flex',
    slug: 'flex',
  },
  {
    title: 'Grid',
    slug: 'grid',
  },
  {
    title: 'PluginHeader',
    slug: 'plugin-header',
  },
  {
    title: 'Header',
    slug: 'header',
  },
  {
    title: 'Link',
    slug: 'link',
  },
  {
    title: 'List',
    slug: 'list',
  },
  {
    title: 'LogViewer',
    slug: 'log-viewer',
    packageName: '@backstage/ui-log-viewer',
    status: 'new',
  },
  {
    title: 'Menu',
    slug: 'menu',
  },
  {
    title: 'MetadataView',
    slug: 'metadata-view',
    packageName: '@backstage/ui-devx',
    status: 'new',
  },
  {
    title: 'NumberField',
    slug: 'number-field',
  },
  {
    title: 'PasswordField',
    slug: 'password-field',
  },
  {
    title: 'Popover',
    slug: 'popover',
  },
  {
    title: 'RadioGroup',
    slug: 'radio-group',
  },
  {
    title: 'SearchAutocomplete',
    slug: 'search-autocomplete',
  },
  {
    title: 'SearchField',
    slug: 'search-field',
  },
  {
    title: 'Select',
    slug: 'select',
  },
  {
    title: 'Separator',
    slug: 'separator',
    status: 'new',
  },
  {
    title: 'Skeleton',
    slug: 'skeleton',
  },
  {
    title: 'Slider',
    slug: 'slider',
  },
  {
    title: 'Status',
    slug: 'status',
    packageName: '@backstage/ui-devx',
    status: 'new',
  },
  {
    title: 'Switch',
    slug: 'switch',
  },
  {
    title: 'Table',
    slug: 'table',
  },
  {
    title: 'Tabs',
    slug: 'tabs',
  },
  {
    title: 'TagGroup',
    slug: 'tag-group',
  },
  {
    title: 'Text',
    slug: 'text',
  },
  {
    title: 'TextAreaField',
    slug: 'text-area-field',
    status: 'new',
  },
  {
    title: 'TextField',
    slug: 'text-field',
  },
  {
    title: 'ToggleButton',
    slug: 'toggle-button',
  },
  {
    title: 'ToggleButtonGroup',
    slug: 'toggle-button-group',
  },
  {
    title: 'Tooltip',
    slug: 'tooltip',
  },
  {
    title: 'VisuallyHidden',
    slug: 'visually-hidden',
  },
];

export const hooks: Page[] = [
  {
    title: 'useBreakpoint',
    slug: 'use-breakpoint',
  },
];
