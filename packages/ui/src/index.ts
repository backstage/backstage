/*
 * Copyright 2024 The Backstage Authors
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

/**
 * Components used by Backstage plugins and apps
 *
 * @packageDocumentation
 */

// Layout components
export * from './components/Box';
export * from './components/Grid';
export * from './components/Flex';
export * from './components/Container';
export * from './components/FullPage';

// UI components
export * from './components/Accordion';
export * from './components/Alert';
export * from './components/Avatar';
export * from './components/Badge';
export * from './components/Button';
export * from './components/Card';
export * from './components/DatePicker';
export * from './components/DateRangePicker';
export * from './components/Dialog';
export * from './components/FieldLabel';
export * from './components/PluginHeader';
export * from './components/Header';
export * from './components/ButtonIcon';
export * from './components/ButtonLink';
export * from './components/Checkbox';
export * from './components/CheckboxGroup';
export * from './components/Combobox';
export * from './components/RadioGroup';
export * from './components/Slider';
export * from './components/Table';
export * from './components/TablePagination';
export * from './components/Tabs';
export * from './components/TagGroup';
export * from './components/Text';
export * from './components/TextField';
export * from './components/TextAreaField';
export * from './components/NumberField';
export * from './components/PasswordField';
export * from './components/Tooltip';
export * from './components/Menu';
export * from './components/Popover';
export * from './components/SearchAutocomplete';
export * from './components/SearchField';
export * from './components/Link';
export * from './components/List';
export * from './components/Select';
export * from './components/Separator';
export * from './components/Skeleton';
export * from './components/Switch';
export * from './components/ToggleButton';
export * from './components/ToggleButtonGroup';
export * from './components/VisuallyHidden';

// Types
export * from './types';

// Re-exported react-aria-components APIs
export * from './react-aria-components';

// Hooks
export { useBreakpoint } from './hooks/useBreakpoint';
export {
  useBgProvider,
  useBgConsumer,
  BgProvider,
  BgReset,
} from './hooks/useBg';
export type {
  BgContextValue,
  BgProviderProps,
  BgResetProps,
} from './hooks/useBg';
export { useAsyncList } from './hooks/useAsyncList';
export type {
  AsyncListSource,
  IdentifiedOption,
  LegacyOption,
  LoadingConfig,
  LoadingState,
  NormalizedOption,
  Option,
  OptionSection,
} from './types/selectableCollection';

export type { BUIMessages } from '@internal/ui-messages';

// Provider
export { BUIProvider } from './provider';
export type {
  BUIProviderProps,
  BUINavigation,
  BUINavigationOptions,
} from './provider';

// Analytics
export { useAnalytics, getNodeText } from './analytics';
export type {
  AnalyticsTracker,
  AnalyticsEventAttributes,
  UseAnalyticsFn,
} from './analytics';
