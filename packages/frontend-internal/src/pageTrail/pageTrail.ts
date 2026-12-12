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

import { useEffect, useRef } from 'react';
import { useVersionedContext } from '@backstage/version-bridge';
import type { AppNode } from '@backstage/frontend-plugin-api';

// The registration side of the page trail, shared by the framework packages.
// The app plugin provides the registry, see pageTrailRegistry in
// @backstage/plugin-app.

/**
 * What a component contributes to the page trail: a breadcrumb, a document
 * title segment, or both.
 *
 * @internal
 */
export interface PageTrailContribution {
  crumb?: { label: string; href: string };
  /** One or more document title segments, outermost first. */
  title?: string[];
  titleKind?: 'default' | 'custom';
}

/** @internal */
export interface PageTrailRegistration {
  update(contribution: PageTrailContribution): void;
  unregister(): void;
}

/**
 * The registration side of the page trail. Its value never changes, so that
 * registering components are not rendered again when the trail changes.
 *
 * @internal
 */
export interface PageTrailContextValue {
  /**
   * Registers a contribution. Entries are ordered by the depth of their node
   * in the app tree, and then by `nesting` within the same node.
   */
  register(
    entry: {
      node?: AppNode;
      nesting: number;
      /**
       * The breadcrumb depth used by earlier versions of
       * `@backstage/frontend-plugin-api`, which places the entry among
       * breadcrumbs registered by those versions.
       */
      breadcrumbDepth?: number;
    } & PageTrailContribution,
  ): PageTrailRegistration;
}

// These keys must match the ones used by the page trail registry in
// @backstage/plugin-app
const PAGE_TRAIL_CONTEXT_KEY = 'page-trail-context';
const PAGE_TRAIL_BREADCRUMBS_KEY = 'page-trail-breadcrumbs';

type PageTrailContextMap = { 1: PageTrailContextValue };
type PageTrailBreadcrumbsMap = {
  1: { items: Array<{ label: string; href: string; depth: number }> };
};

/** @internal */
export function usePageTrailContext(): PageTrailContextValue | undefined {
  return useVersionedContext<PageTrailContextMap>(
    PAGE_TRAIL_CONTEXT_KEY,
  )?.atVersion(1);
}

/**
 * Returns the breadcrumbs of the pages that are currently shown, outermost
 * first, or undefined if the app does not provide the page trail.
 *
 * @internal
 */
export function usePageTrailBreadcrumbs():
  | PageTrailBreadcrumbsMap[1]
  | undefined {
  return useVersionedContext<PageTrailBreadcrumbsMap>(
    PAGE_TRAIL_BREADCRUMBS_KEY,
  )?.atVersion(1);
}

function isEmpty(contribution: PageTrailContribution) {
  return !contribution.crumb && !contribution.title?.length;
}

/**
 * Registers a contribution to the page trail for as long as the calling
 * component is mounted. Nothing is registered while the contribution is
 * empty, for example while a title is still loading.
 *
 * @internal
 */
export function usePageTrailEntry(
  node: AppNode | undefined,
  nesting: number,
  contribution: PageTrailContribution,
) {
  const register = usePageTrailContext()?.register;
  const breadcrumbDepth =
    useVersionedContext<{ 1: number }>('breadcrumbs-depth')?.atVersion(1) ?? 0;
  const registrationRef = useRef<PageTrailRegistration | null>(null);
  const enabled = !isEmpty(contribution);
  const contributionRef = useRef(contribution);
  contributionRef.current = contribution;

  useEffect(() => {
    if (!register || !enabled) {
      return undefined;
    }
    const registration = register({
      node,
      nesting,
      breadcrumbDepth,
      ...contributionRef.current,
    });
    registrationRef.current = registration;
    return () => {
      registration.unregister();
      registrationRef.current = null;
    };
  }, [register, node, nesting, breadcrumbDepth, enabled]);

  // Compared by value, since callers usually pass new objects on every render
  const key = JSON.stringify(contribution);
  useEffect(() => {
    registrationRef.current?.update(contributionRef.current);
  }, [key]);
}

/**
 * Registers a document title segment for a node.
 *
 * @internal
 */
export function useNodeTitle(
  node: AppNode | undefined,
  title: string | undefined,
  kind: 'default' | 'custom',
) {
  usePageTrailEntry(node, 0, {
    title: title ? [title] : undefined,
    titleKind: kind,
  });
}
