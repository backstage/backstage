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

import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import {
  createVersionedContext,
  createVersionedValueMap,
  useVersionedContext,
} from '@backstage/version-bridge';
import type { BreadcrumbEntryData } from './types';
import {
  usePageTrailBreadcrumbs,
  usePageTrailContext,
  usePageTrailEntry,
} from '@internal/frontend';
import { PageTrailNesting, usePageTrailPosition } from '../pageTitle';

const EMPTY: { items: BreadcrumbEntryData[] } = { items: [] };

// The breadcrumbs context of earlier versions of @backstage/plugin-app, which
// is used if the app does not provide the page trail
type LegacyContextMap = {
  1: {
    breadcrumbs: { items: BreadcrumbEntryData[] };
    register(entry: BreadcrumbEntryData): {
      update(label: string, href: string): void;
      unregister(): void;
    };
  };
};

// The nesting depth of breadcrumbs in earlier versions, shared with the
// BreadcrumbEntry of earlier versions of this package
type LegacyDepthMap = { 1: number };
const LegacyDepthContext =
  createVersionedContext<LegacyDepthMap>('breadcrumbs-depth');

function useLegacyBreadcrumbs() {
  return useVersionedContext<LegacyContextMap>(
    'breadcrumbs-context',
  )?.atVersion(1);
}

/**
 * Registers a breadcrumb with the breadcrumbs context of earlier versions of
 * `@backstage/plugin-app`, if the app does not provide the page trail, and
 * places its children one level deeper in the legacy depth order.
 *
 * @internal
 */
export function LegacyBreadcrumbEntry(props: {
  entry?: { label: string; href: string };
  children: ReactNode;
}) {
  const hasTrail = Boolean(usePageTrailContext());
  const register = useLegacyBreadcrumbs()?.register;
  const depth =
    useVersionedContext<LegacyDepthMap>('breadcrumbs-depth')?.atVersion(1) ?? 0;
  const registrationRef = useRef<{
    update(label: string, href: string): void;
  } | null>(null);
  const active = !hasTrail && Boolean(register) && Boolean(props.entry);
  const { label = '', href = '' } = props.entry ?? {};

  useEffect(() => {
    if (!active || !register) {
      return undefined;
    }
    const registration = register({ label, href, depth });
    registrationRef.current = registration;
    return () => {
      registration.unregister();
      registrationRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, register, depth]);

  useEffect(() => {
    registrationRef.current?.update(label, href);
  }, [label, href]);

  const depthValue = useMemo(
    () => createVersionedValueMap({ 1: depth + 1 }),
    [depth],
  );
  return (
    <LegacyDepthContext.Provider value={depthValue}>
      {props.children}
    </LegacyDepthContext.Provider>
  );
}

/**
 * Returns the current breadcrumb entries registered by page components anywhere
 * in the tree. Call this in components that render breadcrumbs (e.g. PluginHeader).
 *
 * @public
 */
export function useBreadcrumbEntries(): { items: BreadcrumbEntryData[] } {
  const breadcrumbs = usePageTrailBreadcrumbs();
  const legacy = useLegacyBreadcrumbs();
  return breadcrumbs ?? legacy?.breadcrumbs ?? EMPTY;
}

/**
 * Registers a breadcrumb entry for the current page. The entry is added on
 * mount and removed on unmount. Wraps its children and increments the depth
 * counter so nested registrations are ordered correctly. Omit the entry to skip
 * registration while keeping children mounted.
 *
 * @remarks
 *
 * The entry also starts a new level for `useNestedPageTitle`, so that
 * segments added within it are placed below those added outside of it.
 *
 * @public
 */
export function BreadcrumbEntry(props: {
  entry?: Omit<BreadcrumbEntryData, 'depth'>;
  children: ReactNode;
}) {
  const position = usePageTrailPosition();
  // Entries registered by the framework for a page use nesting 0, so that
  // entries added by its content come after it
  const nesting = position.nesting + 1;
  const crumb = props.entry
    ? { label: props.entry.label, href: props.entry.href }
    : undefined;
  usePageTrailEntry(position.node, nesting, { crumb });

  return (
    <LegacyBreadcrumbEntry entry={crumb}>
      <PageTrailNesting node={position.node} nesting={nesting}>
        {props.children}
      </PageTrailNesting>
    </LegacyBreadcrumbEntry>
  );
}
