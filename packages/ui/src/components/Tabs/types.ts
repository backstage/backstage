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

import type {
  TabsProps as AriaTabsProps,
  TabListProps as AriaTabListProps,
  TabPanelProps as AriaTabPanelProps,
  TabProps as AriaTabProps,
} from 'react-aria-components';
import { MutableRefObject } from 'react';
import type { BUINavigationOptions } from '../../provider/BUINavigation';

/**
 * Strategies for matching the current route to determine which tab should be active.
 *
 * @public
 */
export type TabMatchStrategy = 'exact' | 'prefix';

/**
 * Own props for the Tabs component.
 *
 * @public
 */
export type TabsOwnProps = {
  className?: string;
  children?: AriaTabsProps['children'];
};

/**
 * Props for the Tabs component.
 *
 * @public
 */
export interface TabsProps
  extends TabsOwnProps,
    Omit<AriaTabsProps, keyof TabsOwnProps> {}

/**
 * Own props for the TabList component.
 *
 * @public
 */
export type TabListOwnProps = {
  className?: string;
  children?: AriaTabListProps<object>['children'];
};

/**
 * Props for the TabList component.
 *
 * @public
 */
export interface TabListProps
  extends TabListOwnProps,
    Omit<AriaTabListProps<object>, 'items' | keyof TabListOwnProps> {}

/**
 * Own props for the Tab component.
 *
 * @public
 */
export type TabOwnProps = {
  className?: string;
  /**
   * Strategy for matching the current route when BUIProvider has a host router.
   * - 'exact': Tab href must exactly match the current pathname (default)
   * - 'prefix': Tab is active if current pathname starts with tab href
   */
  matchStrategy?: TabMatchStrategy;
  href?: AriaTabProps['href'];
  id?: AriaTabProps['id'];
  noTrack?: boolean;
};

/**
 * Props for the Tab component.
 *
 * @public
 */
export interface TabProps
  extends TabOwnProps,
    Omit<AriaTabProps, keyof TabOwnProps | 'render' | 'routerOptions'> {
  /** Options passed to the host router when the tab is activated. */
  /** Options passed to the router configured on BUIProvider. */
  routerOptions?: BUINavigationOptions;
}

/** Context for sharing refs between Tabs and TabList
 *
 * @internal
 */
export interface TabsContextValue {
  tabsRef: React.RefObject<HTMLDivElement | null>;
  tabRefs: React.MutableRefObject<Map<string, HTMLDivElement>>;
  hoveredKey: string | null;
  prevHoveredKey: React.MutableRefObject<string | null>;
  setHoveredKey: (key: string | null) => void;
  setTabRef: (key: string, element: HTMLDivElement | null) => void;
}

/**
 * Own props for the TabPanel component.
 *
 * @public
 */
export type TabPanelOwnProps = {
  className?: string;
};

/**
 * Props for the TabPanel component.
 *
 * @public
 */
export interface TabPanelProps
  extends TabPanelOwnProps,
    Omit<AriaTabPanelProps, keyof TabPanelOwnProps> {}

/**
 * Own props for the TabsIndicators component.
 *
 * @internal
 */
export type TabsIndicatorsOwnProps = {
  tabRefs: MutableRefObject<Map<string, HTMLDivElement>>;
  tabsRef: MutableRefObject<HTMLDivElement | null>;
  hoveredKey: string | null;
  prevHoveredKey: MutableRefObject<string | null>;
};

/**
 * Props for the TabsIndicators component.
 *
 * @internal
 */
export interface TabsIndicatorsProps extends TabsIndicatorsOwnProps {}
