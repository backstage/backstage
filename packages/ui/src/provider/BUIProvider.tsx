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

import { BUIMessagesProvider } from '@internal/ui-messages';
import { useContext, useMemo, type ReactNode } from 'react';
import { createVersionedValueMap } from '@backstage/version-bridge';
import { BUIContext, type BUIContextVersions } from './BUIContext';
import type { UseAnalyticsFn } from '../analytics/types';
import type { BUINavigation } from './BUINavigation';

/** @public */
export type BUIProviderProps = {
  /**
   * Translates built-in labels. Substitute named `{{values}}` in plain text
   * and use a numeric `count` to select the language's cardinal plural form.
   * Return the already formatted English default for unknown keys.
   * Omit the hook to inherit the parent provider.
   */
  useTranslation?: () => (
    key: string,
    defaultValue: string,
    values?: Record<string, string | number>,
  ) => string;
  /** Analytics hook. Inherits the enclosing provider when omitted. */
  useAnalytics?: UseAnalyticsFn;
  /**
   * Hook called at each consuming component to bind navigation, href
   * resolution and the active pathname to that component's route scope.
   * When omitted, inherits an enclosing host hook. Without a host hook,
   * components use an explicitly supplied React Aria router or browser navigation.
   */
  useNavigation?: () => BUINavigation;
  children: ReactNode;
};

/**
 * Provides integration capabilities to all descendant BUI components.
 *
 * An explicit host hook supplies navigation, href resolution, and active-state
 * detection, including for independently loaded BUI components. BUI components
 * bind this hook to React Aria at their own route scope. Without a host hook,
 * components use an explicitly supplied React Aria router or browser navigation.
 *
 * React Aria components used directly need their own routing integration.
 *
 * External links, downloads, and links with non-self targets use native browser
 * navigation. Components outside a routing context also use native links.
 *
 * @example
 * ```tsx
 * import { BUIProvider } from '@backstage/ui';
 * import { useAnalytics as useBackstageAnalytics } from '@backstage/core-plugin-api';
 *
 * function App() {
 *   return (
 *     <BUIProvider useAnalytics={useBackstageAnalytics}>
 *       <AppContent />
 *     </BUIProvider>
 *   );
 * }
 * ```
 *
 * @public
 */
export function BUIProvider(props: BUIProviderProps) {
  const {
    useAnalytics: providedUseAnalytics,
    useNavigation: providedUseNavigation,
    children,
  } = props;
  const parent = useContext(BUIContext);
  const legacy = parent?.atVersion(2);
  const useAnalytics =
    providedUseAnalytics ?? (legacy ?? parent?.atVersion(1))?.useAnalytics;
  const useNavigation =
    providedUseNavigation ?? parent?.atVersion(3)?.useNavigation;
  const value = useMemo(
    () =>
      createVersionedValueMap<BUIContextVersions>({
        1: { useAnalytics },
        ...(legacy ? { 2: { ...legacy, useAnalytics } } : {}),
        3: { useAnalytics, useNavigation },
      }),
    [legacy, useAnalytics, useNavigation],
  );

  return (
    <BUIContext.Provider value={value}>
      {props.useTranslation ? (
        <BUIMessagesProvider useTranslation={props.useTranslation}>
          {children}
        </BUIMessagesProvider>
      ) : (
        children
      )}
    </BUIContext.Provider>
  );
}
