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

import { type ReactNode } from 'react';
import {
  LegacyBreadcrumbsContext,
  PageTrailBreadcrumbsContext,
  PageTrailContext,
  usePageTrailRegistry,
} from './pageTrailRegistry';

/**
 * Provides the page trail, which breadcrumbs and document title segments are
 * registered with, from the root of the app.
 *
 * @internal
 */
export function PageRegistryProvider(props: { children: ReactNode }) {
  const { value, breadcrumbsValue, legacyValue } = usePageTrailRegistry();
  return (
    <PageTrailContext.Provider value={value}>
      <PageTrailBreadcrumbsContext.Provider value={breadcrumbsValue}>
        <LegacyBreadcrumbsContext.Provider value={legacyValue}>
          {props.children}
        </LegacyBreadcrumbsContext.Provider>
      </PageTrailBreadcrumbsContext.Provider>
    </PageTrailContext.Provider>
  );
}
