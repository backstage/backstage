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

import { FrontendExtensionManifest } from './types';

/** The ID of the extension that pages are attached to. */
export const APP_ROUTES = { id: 'app/routes', input: 'routes' };

const ROUTE_PATH_DATA_ID = 'core.routing.path';
const TITLE_DATA_ID = 'core.title';

/** The default attachment point of a blueprint. */
export type BlueprintAttachTo =
  | { id: string; input: string }
  | { relative: { kind?: string; name?: string }; input: string };

/** How a param of a blueprint is read from the types of an extension. */
type ParamSpec = {
  /**
   * The type of the param. Params of the type `string` must be string
   * literals, and `routeRef` params are matched against the plugin routes.
   * Params of the type `ignored` only exist to be used by the loaded plugin.
   */
  type: 'string' | 'routeRef' | 'ignored';
  required?: boolean;
};

/** The params of an extension that are read from its types. */
export interface ReadBlueprintParams {
  /** The string literal params, keyed by param name */
  strings: { [name: string]: string };
  /** The name of the plugin route that the route ref of the extension is */
  routeRefName?: string;
}

/**
 * A blueprint that can be deferred. The manifest of an extension made with one
 * is created from its params, without running the blueprint factory.
 */
export type CoreBlueprint = {
  /** The name of the blueprint export */
  name: string;
  /** The package that exports the blueprint */
  packageName: string;
  kind: string;
  attachTo: BlueprintAttachTo;
} & (
  | {
      type: 'api';
    }
  | {
      type: 'page' | 'element';
      /** The params that the blueprint accepts, any other param is rejected */
      params: { [name: string]: ParamSpec };
      /** Whether the route ref must be one of the routes of the plugin */
      routeRefIsPluginRoute: boolean;
      /** Creates the part of the manifest that depends on the blueprint */
      createManifest(
        params: ReadBlueprintParams,
      ): Pick<FrontendExtensionManifest, 'page' | 'element'>;
    }
);

const ENTITY_FILTER_EXPRESSION_DATA_ID = 'catalog.entity-filter-expression';
const ENTITY_CARD_TYPE_DATA_ID = 'catalog.entity-card-type';

/**
 * The blueprints that extensions can be deferred with, keyed by the kind of
 * the extensions that they create. These are the blueprints of
 * `@backstage/frontend-plugin-api`, along with the entity card blueprint of
 * `@backstage/plugin-catalog-react`. Extensions made with any other blueprint
 * are not deferrable, since their outputs can't be known without running the
 * blueprint.
 */
export const CORE_BLUEPRINTS: { [kind: string]: CoreBlueprint } = {
  api: {
    name: 'ApiBlueprint',
    packageName: '@backstage/frontend-plugin-api',
    type: 'api',
    kind: 'api',
    attachTo: { id: 'root', input: 'apis' },
  },
  page: {
    name: 'PageBlueprint',
    packageName: '@backstage/frontend-plugin-api',
    type: 'page',
    kind: 'page',
    attachTo: APP_ROUTES,
    params: {
      path: { type: 'string', required: true },
      title: { type: 'string' },
      routeRef: { type: 'routeRef' },
      loader: { type: 'ignored' },
      noHeader: { type: 'ignored' },
    },
    routeRefIsPluginRoute: false,
    // The path and title config of a page are applied by its stand-in
    createManifest: ({ strings: { path, title }, routeRefName }) => ({
      page: {
        path: path!,
        ...(title !== undefined ? { title } : {}),
        ...(routeRefName ? { routeRefName } : {}),
      },
    }),
  },
  'sub-page': {
    name: 'SubPageBlueprint',
    packageName: '@backstage/frontend-plugin-api',
    type: 'element',
    kind: 'sub-page',
    attachTo: { relative: { kind: 'page' }, input: 'pages' },
    params: {
      path: { type: 'string', required: true },
      title: { type: 'string', required: true },
      routeRef: { type: 'routeRef' },
      loader: { type: 'ignored', required: true },
    },
    routeRefIsPluginRoute: true,
    createManifest: ({ strings: { path, title }, routeRefName }) => ({
      element: {
        data: {
          [ROUTE_PATH_DATA_ID]: path,
          [TITLE_DATA_ID]: title,
        },
        ...(routeRefName ? { routeRefName } : {}),
        // The stand-in of a sub-page applies its path and title config
        configOutputs: {
          path: { dataRefId: ROUTE_PATH_DATA_ID, type: 'string' },
          title: { dataRefId: TITLE_DATA_ID, type: 'string' },
        },
      },
    }),
  },
  'entity-card': {
    name: 'EntityCardBlueprint',
    packageName: '@backstage/plugin-catalog-react',
    type: 'element',
    kind: 'entity-card',
    attachTo: { id: 'entity-content:catalog/overview', input: 'cards' },
    params: {
      loader: { type: 'ignored', required: true },
      // Only string filters are passed on as they are, any other filter is
      // turned into a function by the blueprint
      filter: { type: 'string' },
      type: { type: 'string' },
    },
    routeRefIsPluginRoute: false,
    createManifest: ({ strings: { filter, type } }) => ({
      element: {
        data: {
          ...(filter !== undefined
            ? { [ENTITY_FILTER_EXPRESSION_DATA_ID]: filter }
            : {}),
          ...(type !== undefined ? { [ENTITY_CARD_TYPE_DATA_ID]: type } : {}),
        },
        // The stand-in of a card applies string filter and type config. A
        // filter that is an object is turned into a function by the
        // blueprint, so the plugin is loaded when it is configured.
        configOutputs: {
          filter: {
            dataRefId: ENTITY_FILTER_EXPRESSION_DATA_ID,
            type: 'string',
          },
          type: { dataRefId: ENTITY_CARD_TYPE_DATA_ID, type: 'string' },
        },
      },
    }),
  },
};
