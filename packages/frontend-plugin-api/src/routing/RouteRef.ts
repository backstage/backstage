/*
 * Copyright 2020 The Backstage Authors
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

import { OpaqueRouteRef } from '@internal/frontend';
import { describeParentCallSite } from './describeParentCallSite';
import { AnyRouteRefParams } from './types';

/**
 * Absolute route reference.
 *
 * @remarks
 *
 * See {@link https://backstage.io/docs/plugins/composability#routing-system}.
 *
 * @public
 */
export interface RouteRef<
  TParams extends AnyRouteRefParams = AnyRouteRefParams,
> {
  /** Marker for an opaque route reference. */
  readonly $$type: '@backstage/RouteRef';
  /** The route parameters that the bound path must supply. */
  readonly T: TParams;
}

/**
 * Create a {@link RouteRef} from a route descriptor.
 *
 * @param config - Description of the route reference to be created.
 * @public
 */
export function createRouteRef<
  // ParamKeys is narrowed to the literal union of param name strings.
  // Defaulting to never means we get undefined params when the array is empty or omitted.
  TParamKeys extends string = never,
  const TId extends string | undefined = undefined,
>(config?: {
  /**
   * An ID that identifies the route reference among the routes of a plugin,
   * which is recorded in the type of the route reference. It lets tools match
   * a route reference that is passed to a page with the routes of the plugin
   * without running the plugin, for example the Backstage CLI when it creates
   * the manifest of a plugin that can be deferred. Use the ID of the extension
   * that the route reference is passed to, for example `page:my-plugin` or
   * `sub-page:my-plugin/settings`.
   */
  id?: TId;

  /** A list of parameter names that the path that this route ref is bound to must contain */
  readonly params?: TParamKeys[];

  /** An ID of another route ref that this ref is an alias for, used to avoid duplicate route warnings when the same feature is reached through multiple routes. */
  aliasFor?: string;
}): RouteRef<
  [TParamKeys] extends [never] ? undefined : { [param in TParamKeys]: string }
> &
  // The ID only exists at the type level, and is never present at runtime
  ([TId] extends [string] ? { readonly I: TId } : unknown) {
  const params = (config?.params ?? []) as string[];
  const creationSite = describeParentCallSite();

  let id: string | undefined = undefined;

  return OpaqueRouteRef.createInstance('v1', {
    T: undefined as any,
    getParams() {
      return params;
    },
    getDescription() {
      if (id) {
        return id;
      }
      return config?.id
        ? `${config.id}, created at '${creationSite}'`
        : `created at '${creationSite}'`;
    },
    alias: config?.aliasFor,
    setId(newId: string) {
      if (!newId) {
        throw new Error(`RouteRef id must be a non-empty string`);
      }
      if (id && id !== newId) {
        throw new Error(
          `RouteRef was referenced twice as both '${id}' and '${newId}'`,
        );
      }
      id = newId;
    },
    toString(): string {
      return `routeRef{id=${id},at='${creationSite}'}`;
    },
  });
}
