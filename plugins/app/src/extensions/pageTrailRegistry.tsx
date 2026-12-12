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

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppNode,
  BreadcrumbEntryData,
  useApiHolder,
} from '@backstage/frontend-plugin-api';
import { documentTitleApiRef } from '@backstage/plugin-app-react';
import {
  createVersionedContext,
  createVersionedValueMap,
} from '@backstage/version-bridge';

interface Contribution {
  crumb?: { label: string; href: string };
  title?: string[];
  titleKind?: 'default' | 'custom';
}

interface Registration {
  update(contribution: Contribution): void;
  unregister(): void;
}

interface TrailRecord extends Contribution {
  node?: AppNode;
  nesting: number;
  breadcrumbDepth?: number;
}

type ContextMap = {
  1: { register(entry: TrailRecord): Registration };
};

/**
 * Provides the registration of page trail entries. Its value never changes,
 * so that registering components are not rendered again when the trail
 * changes.
 */
export const PageTrailContext =
  createVersionedContext<ContextMap>('page-trail-context');

type BreadcrumbsContextMap = {
  1: { items: BreadcrumbEntryData[] };
};

/** Provides the breadcrumbs of the current page trail. */
export const PageTrailBreadcrumbsContext =
  createVersionedContext<BreadcrumbsContextMap>('page-trail-breadcrumbs');

type LegacyContextMap = {
  1: {
    breadcrumbs: { items: BreadcrumbEntryData[] };
    register(entry: BreadcrumbEntryData): {
      update(label: string, href: string): void;
      unregister(): void;
    };
  };
};

/**
 * The breadcrumbs context of earlier versions of
 * `@backstage/frontend-plugin-api`, which is provided from the same page
 * trail so that breadcrumbs keep working across versions.
 */
export const LegacyBreadcrumbsContext =
  createVersionedContext<LegacyContextMap>('breadcrumbs-context');

function getDepth(node?: AppNode): number {
  // Entries without a node, such as those registered through the legacy
  // breadcrumbs context, have no place in the app tree. They are placed after
  // all others here, and among the breadcrumbs by their breadcrumb depth.
  if (!node) {
    return Number.POSITIVE_INFINITY;
  }
  let depth = 0;
  for (let n = node?.edges.attachedTo?.node; n; n = n.edges.attachedTo?.node) {
    depth += 1;
  }
  return depth;
}

/**
 * Orders the records by the depth of their node in the app tree, and then by
 * their nesting within the same node. The sort is stable, so records that tie
 * keep their registration order.
 */
function sortRecords(records: TrailRecord[]): TrailRecord[] {
  return records
    .map(record => ({ record, depth: getDepth(record.node) }))
    .sort(
      (a, b) =>
        (a.depth === b.depth ? 0 : a.depth - b.depth) ||
        a.record.nesting - b.record.nesting,
    )
    .map(({ record }) => record);
}

function toBreadcrumbs(sorted: TrailRecord[]): BreadcrumbEntryData[] {
  let crumbs = sorted.filter(record => record.crumb);
  // Entries registered through the legacy context have no node, so they can
  // only be placed among the others by the breadcrumb depth that both share
  if (crumbs.some(record => !record.node)) {
    crumbs = crumbs
      .map((record, index) => ({ record, index }))
      .sort(
        (a, b) =>
          (a.record.breadcrumbDepth ?? Infinity) -
            (b.record.breadcrumbDepth ?? Infinity) || a.index - b.index,
      )
      .map(({ record }) => record);
  }
  // The depth is the nesting depth of the breadcrumb, as in earlier versions,
  // so that siblings share it
  return crumbs.flatMap(({ crumb, breadcrumbDepth }, index) =>
    crumb
      ? [
          {
            label: crumb.label,
            href: crumb.href,
            depth: breadcrumbDepth ?? index,
          },
        ]
      : [],
  );
}

/**
 * Turns the records into document title segments. Each node, and each nesting
 * level within it, contributes its own segments; a custom title replaces the
 * default one at the same position.
 */
function toSegments(sorted: TrailRecord[]): string[] {
  const groups = new Map<string, { default?: string[]; custom?: string[] }>();
  const nodeIds = new Map<AppNode | undefined, number>();
  for (const { node, nesting, title, titleKind = 'default' } of sorted) {
    if (!title?.length) {
      continue;
    }
    if (!nodeIds.has(node)) {
      nodeIds.set(node, nodeIds.size);
    }
    const key = `${nodeIds.get(node)}:${nesting}`;
    const group = groups.get(key) ?? {};
    group[titleKind] ??= title;
    groups.set(key, group);
  }
  return Array.from(groups.values()).flatMap(
    group => group.custom ?? group.default ?? [],
  );
}

/**
 * The page trail: the pages that are currently shown, as registered by the
 * page blueprints, extension boundaries, `BreadcrumbEntry` and
 * `usePageTitle` from `@backstage/frontend-plugin-api`. The breadcrumbs and
 * the document title are both derived from it, and the title is forwarded to
 * the `DocumentTitleApi` whenever it changes. Used by
 * {@link PageRegistryProvider}.
 *
 * @internal
 */
export function usePageTrailRegistry() {
  const documentTitleApi = useApiHolder().get(documentTitleApiRef);
  const [records, setRecords] = useState<TrailRecord[]>([]);

  const sorted = useMemo(() => sortRecords(records), [records]);
  const breadcrumbs = useMemo(
    () => ({ items: toBreadcrumbs(sorted) }),
    [sorted],
  );

  // register never changes, so that registrations survive re-renders
  const register = useMemo(
    () =>
      (entry: TrailRecord): Registration => {
        const record = { ...entry };
        setRecords(prev => [...prev, record]);
        return {
          update(contribution: Contribution) {
            if (
              record.crumb?.label === contribution.crumb?.label &&
              record.crumb?.href === contribution.crumb?.href &&
              record.title?.join('\0') === contribution.title?.join('\0') &&
              record.titleKind === contribution.titleKind
            ) {
              return;
            }
            Object.assign(record, contribution);
            setRecords(prev => [...prev]);
          },
          unregister() {
            setRecords(prev => prev.filter(r => r !== record));
          },
        };
      },
    [],
  );

  // Only forward the segments when they have actually changed, since the
  // records also change with the breadcrumbs, or when a segment is removed
  // and added back with the same title
  const lastSegmentsRef = useRef<string[] | undefined>(undefined);
  useEffect(() => {
    if (!documentTitleApi) {
      return;
    }
    const segments = toSegments(sorted);
    const last = lastSegmentsRef.current;
    if (
      last &&
      last.length === segments.length &&
      last.every((segment, index) => segment === segments[index])
    ) {
      return;
    }
    lastSegmentsRef.current = segments;
    documentTitleApi.setTitle({ segments });
  }, [documentTitleApi, sorted]);

  const value = useMemo(
    () => createVersionedValueMap({ 1: { register } }),
    [register],
  );
  const breadcrumbsValue = useMemo(
    () => createVersionedValueMap({ 1: breadcrumbs }),
    [breadcrumbs],
  );

  // The registration through the legacy context must not change along with
  // the breadcrumbs, since its users register again whenever it changes
  const legacyRegister = useMemo(
    () => (entry: BreadcrumbEntryData) => {
      const registration = register({
        nesting: entry.depth,
        breadcrumbDepth: entry.depth,
        crumb: { label: entry.label, href: entry.href },
      });
      return {
        update(label: string, href: string) {
          registration.update({ crumb: { label, href } });
        },
        unregister: registration.unregister,
      };
    },
    [register],
  );
  const legacyValue = useMemo(
    () =>
      createVersionedValueMap({
        1: { breadcrumbs, register: legacyRegister },
      }),
    [breadcrumbs, legacyRegister],
  );
  return { value, breadcrumbsValue, legacyValue };
}
