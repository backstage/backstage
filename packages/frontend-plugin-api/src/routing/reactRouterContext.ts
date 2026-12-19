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

import { useContext, type Context } from 'react';
import { unwrapReactRouterContext } from '@internal/frontend';
import {
  UNSAFE_DataRouterContext,
  UNSAFE_LocationContext,
  UNSAFE_NavigationContext,
  UNSAFE_RouteContext,
} from 'react-router-dom';

interface LocationContextValue {
  location: import('./AppLocation').AppLocation;
}

interface NavigationContextValue {
  basename: string;
  navigator: {
    createHref(to: {
      pathname?: string;
      search?: string;
      hash?: string;
    }): string;
    go(delta: number): void;
    push(to: unknown, state?: unknown, options?: unknown): void;
    replace(to: unknown, state?: unknown, options?: unknown): void;
  };
  future?: { v7_relativeSplatPath?: boolean };
}

interface RouteContextValue {
  outlet: unknown;
  matches: Array<{
    pathname: string;
    pathnameBase: string;
    params: Record<string, string | undefined>;
    route: { path?: string };
  }>;
  isDataRoute: boolean;
}

// React Router's own contexts, typed with the parts this package reads. Old
// frontend fallbacks use them to read React Router, while routerless new
// frontend chrome sees their empty defaults instead of throwing during render.
export const LocationContext =
  UNSAFE_LocationContext as unknown as Context<LocationContextValue>;
export const NavigationContext =
  UNSAFE_NavigationContext as unknown as Context<NavigationContextValue>;
export const RouteContext =
  UNSAFE_RouteContext as unknown as Context<RouteContextValue>;
export const DataRouterContext =
  UNSAFE_DataRouterContext as unknown as Context<object>;

/** Reads a React Router context without requiring a router to be present. */
export function useRouterContext<T>(context: Context<T>): T | undefined {
  return unwrapReactRouterContext(useContext(context)) ?? undefined;
}

/** Legacy route refs include the configured basename; framework targets do not. */
export function stripLegacyBasename(to: string, basename = '/'): string {
  const base = basename.replace(/\/+$/, '');
  if (!base || !to.toLowerCase().startsWith(base.toLowerCase())) {
    return to;
  }
  const rest = to.slice(base.length);
  if (rest && !/^[/?#]/.test(rest)) {
    return to;
  }
  // Strip exactly one configured basename, never repeated arbitrary segments.
  return rest.startsWith('/') ? rest : `/${rest}`;
}
