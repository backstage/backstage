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

import { useMemo, type ReactNode } from 'react';
import {
  createVersionedContext,
  createVersionedValueMap,
  useVersionedContext,
} from '@backstage/version-bridge';
import type { AppNode } from '../apis/definitions/AppTreeApi';
import { useAppNode } from '../components/AppNodeProvider';
import { coreExtensionData } from '../wiring/coreExtensionData';

import { usePageTrailEntry } from '@internal/frontend';

const NESTING_KEY = 'page-trail-nesting';

type NestingMap = { 1: { node?: AppNode; nesting: number } };

const NestingContext = createVersionedContext<NestingMap>(NESTING_KEY);

/**
 * Returns the routable node that the calling component belongs to, and its
 * nesting level within that node. Without a routable node above, the closest
 * node is used, such as the page that stands in for one in tests. The nesting
 * level is 0 outside of any {@link PageTrailNesting} for the same node.
 *
 * @internal
 */
export function usePageTrailPosition(): { node?: AppNode; nesting: number } {
  const appNode = useAppNode();
  const node = findRoutableNode(appNode) ?? appNode;
  const ctx = useVersionedContext<NestingMap>(NESTING_KEY)?.atVersion(1);
  return { node, nesting: ctx && ctx.node === node ? ctx.nesting : 0 };
}

/**
 * Wraps children in the next nesting level, so that what they register is
 * ordered after what the wrapping component registered.
 *
 * @internal
 */
export function PageTrailNesting(props: {
  node?: AppNode;
  nesting: number;
  children: ReactNode;
}) {
  const { node, nesting } = props;
  const value = useMemo(
    () => createVersionedValueMap({ 1: { node, nesting } }),
    [node, nesting],
  );
  return (
    <NestingContext.Provider value={value}>
      {props.children}
    </NestingContext.Provider>
  );
}

/**
 * Finds the closest node, starting at the given one, that has a route path.
 * Only those nodes own a segment of the document title.
 */
function findRoutableNode(node?: AppNode): AppNode | undefined {
  for (let current = node; current; current = current.edges.attachedTo?.node) {
    if (current.instance?.getData(coreExtensionData.routePath) !== undefined) {
      return current;
    }
  }
  return undefined;
}

/**
 * Sets the document title segment of the page or sub-page that the calling
 * component is rendered within, for as long as the component is mounted.
 *
 * @remarks
 *
 * Each page and sub-page contributes one segment to the document title, which
 * by default is its title. This hook replaces that segment, for example with
 * the name of the item that the page is showing once it has loaded. When
 * called from within an extension that does not have a route path of its own,
 * such as a card, it applies to the closest enclosing page.
 *
 * If several components set the title of the same page, the one that
 * registered first wins. Since effects run for children before their parents,
 * that is usually the most deeply nested one.
 *
 * Passing an empty or undefined title keeps the default segment, which is
 * useful while the title is still loading. To add segments for views that a
 * page routes to on its own, use {@link useNestedPageTitle} instead. How the
 * segments are turned into the final document title is decided by the app.
 *
 * @example
 * ```tsx
 * function ItemPage() {
 *   const item = useItem();
 *   usePageTitle(item?.name);
 *   // ...
 * }
 * ```
 *
 * @public
 */
export function usePageTitle(title: string | undefined): void {
  // Always the segment of the page itself, regardless of any nesting within it
  const { node } = usePageTrailPosition();
  usePageTrailEntry(node, 0, {
    title: title ? [title] : undefined,
    titleKind: 'custom',
  });
}

/**
 * Adds document title segments below those of the page that the calling
 * component is rendered within, for as long as the component is mounted.
 *
 * @remarks
 *
 * This is meant for pages that do their own routing or tabs beyond their
 * sub-pages, to describe the view that is shown within the page. Pages that
 * only want a more specific title for themselves should use
 * {@link usePageTitle} instead.
 *
 * Several segments can be added at once, outermost first, which the app joins
 * with its configured separator. Within a {@link BreadcrumbEntry}, the
 * segments are placed below those added outside of it, so nested views that
 * each register a breadcrumb stack in order. Within the same level, the caller
 * that registered first wins, which is usually the most deeply nested one.
 * Passing an empty or undefined value adds nothing.
 *
 * @example
 * ```tsx
 * function ProfileSettings() {
 *   // Results in for example "Profile | Settings | My Plugin | Backstage"
 *   useNestedPageTitle(['Settings', 'Profile']);
 *   // ...
 * }
 * ```
 *
 * @public
 */
export function useNestedPageTitle(
  segments: string | string[] | undefined,
): void {
  const { node, nesting } = usePageTrailPosition();
  const titles = (Array.isArray(segments) ? segments : [segments]).filter(
    (segment): segment is string => Boolean(segment),
  );
  usePageTrailEntry(node, nesting + 1, {
    title: titles.length ? titles : undefined,
    titleKind: 'custom',
  });
}
