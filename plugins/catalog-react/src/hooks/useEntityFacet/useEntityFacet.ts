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

import isEqual from 'lodash/isEqual';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { GetEntityFacetsRequest } from '@backstage/catalog-client';
import { EntityFacetRequest } from './EntityFacetLoader';
import { requestKey } from './requestKey';
import { useEntityFacetLoader } from './useEntityFacetLoader';

/**
 * The result of {@link useEntityFacet}.
 *
 * @alpha
 */
export type UseEntityFacetResult =
  | { loading: true; values?: undefined; error?: undefined }
  | {
      loading: false;
      /**
       * The facet's values, sorted by value. While the current values load, these can be the
       * remembered ones from an earlier load. If loading failed and nothing
       * was remembered, this is empty.
       */
      values: Array<{ value: string; count: number }>;
      error?: Error;
    };

type LiveState = {
  // The request these results were loaded for. A new request object is made
  // whenever the request changes, so results of an earlier request with the
  // same content, such as when switching from A to B and back, aren't used.
  request: EntityFacetRequest;
  values?: Array<{ value: string; count: number }>;
  error?: Error;
};

/**
 * Loads the values of an entity facet, sorted by value.
 *
 * @remarks
 *
 * Facets that several components request around the same time are loaded in
 * a single catalog call. Values remembered from an earlier load are returned
 * right away, and are replaced by the current values once those have loaded.
 * The component only renders again if the current values differ from the
 * remembered ones, and the returned `values` array keeps its identity until
 * then, so it can be used as a dependency of memoized computations.
 *
 * The values are sorted by value with a locale-aware comparison, the same way
 * on every database. Sort them yourself for another order, such as by count.
 *
 * @alpha
 */
export function useEntityFacet(
  facet: string,
  options?: Omit<GetEntityFacetsRequest, 'facets'>,
): UseEntityFacetResult {
  const facetLoader = useEntityFacetLoader();
  const request: EntityFacetRequest = { ...options, facet };
  const key = requestKey(request);

  // The request object is new on every render; key captures its content.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stableRequest = useMemo(() => request, [key]);

  // Remembered values can change once the signed-in user is known.
  // useSyncExternalStore also catches a change that happens between this
  // render and the subscription.
  const rememberedVersion = useSyncExternalStore(
    useMemo(
      () => (listener: () => void) => facetLoader.onRememberedChange(listener),
      [facetLoader],
    ),
    () => facetLoader.rememberedVersion,
  );
  const remembered = useMemo(
    () => facetLoader.getRememberedFacet(stableRequest),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [facetLoader, stableRequest, rememberedVersion],
  );
  const [live, setLive] = useState<LiveState>();

  // Read when a response arrives rather than being a dependency of the effect,
  // so that remembered values that become known don't load the facet again.
  const rememberedRef = useRef(remembered);
  rememberedRef.current = remembered;

  useEffect(() => {
    let cancelled = false;
    facetLoader.getFacet(stableRequest).then(
      values => {
        if (cancelled) {
          return;
        }
        if (isEqual(values, rememberedRef.current)) {
          // Values equal to the remembered ones are not a change, and must
          // not cause a repaint. Earlier results for this request, such as
          // an error, are outdated though, so they are cleared. Returning the
          // same state when there is nothing to clear skips the render.
          setLive(prev => (prev?.request === stableRequest ? undefined : prev));
        } else {
          setLive({ request: stableRequest, values });
        }
      },
      error => {
        if (!cancelled) {
          setLive({ request: stableRequest, error });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [facetLoader, stableRequest]);

  const current = live?.request === stableRequest ? live : undefined;
  if (current?.values) {
    return { loading: false, values: current.values };
  }
  if (current?.error) {
    return { loading: false, values: remembered ?? [], error: current.error };
  }
  if (remembered) {
    return { loading: false, values: remembered };
  }
  return { loading: true };
}
