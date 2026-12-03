/*
 * Copyright 2023 The Backstage Authors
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

import { OpaqueFrontendPlugin } from '@internal/frontend';
import {
  ExtensionDefinition,
  OverridableExtensionDefinition,
} from './createExtension';
import {
  ResolveExtensionId,
  resolveExtensionDefinition,
  resolveExtensionDefinitions,
  throwOnDuplicateExtensionIds,
} from './resolveExtensionDefinition';
import { FeatureFlagConfig } from './types';
import { MakeSortedExtensionsMap } from './MakeSortedExtensionsMap';
import { JsonObject } from '@backstage/types';
import { IconElement } from '../icons/types';
import { RouteRef, SubRouteRef, ExternalRouteRef } from '../routing';
import { ID_PATTERN } from './constants';
import { FilterPredicate } from '@backstage/filter-predicates';

/**
 * Information about the plugin.
 *
 * @public
 * @remarks
 *
 * This interface is intended to be extended via [module
 * augmentation](https://www.typescriptlang.org/docs/handbook/declaration-merging.html#module-augmentation)
 * in order to add fields that are specific to each project.
 *
 * For example, one might add a `slackChannel` field that is read from the
 * opaque manifest file.
 *
 * See the options for `createApp` for more information about how to
 * customize the parsing of manifest files.
 */
export interface FrontendPluginInfo {
  /**
   * The name of the package that implements the plugin.
   */
  packageName?: string;

  /**
   * The version of the plugin, typically the version of the package.json file.
   */
  version?: string;

  /**
   * As short description of the plugin, typically the description field in
   * package.json.
   */
  description?: string;

  /**
   * The owner entity references of the plugin.
   */
  ownerEntityRefs?: string[];

  /**
   * Links related to the plugin.
   */
  links?: Array<{ title: string; url: string }>;
}

/**
 * Options for providing information for a plugin.
 *
 * @public
 */
export type FrontendPluginInfoOptions = {
  /**
   * A loader function for the package.json file for the plugin.
   */
  packageJson?: () => Promise<{ name: string } & JsonObject>;
  /**
   * A loader function for an opaque manifest file for the plugin.
   */
  manifest?: () => Promise<JsonObject>;
};

/**
 * The values of a plugin that are known statically, captured from the literal
 * values passed to {@link createFrontendPlugin}.
 *
 * @remarks
 *
 * This only exists at the type level and is never present at runtime. It lets
 * tools read what a plugin declares from the emitted type declarations of a
 * package, without running the package code.
 *
 * @public
 */
export type FrontendPluginLiterals = {
  pluginId?: unknown;
  title?: unknown;
  if?: unknown;
  /**
   * The IDs of the extensions of the plugin, in the order that they were
   * passed. This is a tuple if the order is known.
   */
  extensionIds?: unknown;
};

/**
 * The error that is reported for an extension that was given a route ref with
 * an ID that does not match the ID of the extension.
 *
 * @public
 * @ignore
 */
export type RouteRefIdMismatch<TExpected, TActual> = {
  'The ID of the route ref must match the ID of the extension': {
    expected: TExpected;
    actual: TActual;
  };
};

/**
 * Checks each extension that was given a route ref created with an ID, and
 * requires that ID to match the ID that the extension gets in the plugin.
 *
 * @public
 * @ignore
 */
export type ValidateRouteRefIds<
  TExtensions extends readonly ExtensionDefinition[],
  TId extends string,
> = {
  -readonly [K in keyof TExtensions]: TExtensions[K] extends ExtensionDefinition<
    infer IParams
  >
    ? IParams['literals'] extends {
        params: { routeRef: { id: infer IRouteRefId extends string } };
      }
      ? ResolveExtensionId<TExtensions[K], TId> extends infer IExpected
        ? [IExpected] extends [never]
          ? unknown
          : [IRouteRefId] extends [IExpected]
          ? unknown
          : RouteRefIdMismatch<IExpected, IRouteRefId>
        : unknown
      : unknown
    : unknown;
};

/**
 * A variant of the {@link FrontendPlugin} interface that can also be used to install overrides for the plugin.
 *
 * @public
 */
export interface OverridableFrontendPlugin<
  TRoutes extends { [name in string]: RouteRef | SubRouteRef } = {
    [name in string]: RouteRef | SubRouteRef;
  },
  TExternalRoutes extends { [name in string]: ExternalRouteRef } = {
    [name in string]: ExternalRouteRef;
  },
  TExtensionMap extends { [id in string]: ExtensionDefinition } = {
    [id in string]: ExtensionDefinition;
  },
  TLiterals extends FrontendPluginLiterals = FrontendPluginLiterals,
> extends FrontendPlugin<TRoutes, TExternalRoutes> {
  /**
   * The literal values that the plugin was created with. Only exists at the
   * type level and is never present at runtime.
   */
  readonly literals?: TLiterals;
  getExtension<TId extends keyof TExtensionMap>(
    id: TId,
  ): OverridableExtensionDefinition<TExtensionMap[TId]['T']>;
  withOverrides(options: {
    /**
     * Extensions to add to the plugin. An extension that overrides an existing
     * extension replaces it at its original position in the plugin's list of
     * extensions, while other extensions are appended at the end.
     */
    extensions?: Array<ExtensionDefinition>;

    /**
     * Overrides the shared condition that applies to all extensions in the plugin.
     */
    if?: FilterPredicate;

    /**
     * Overrides the display title of the plugin.
     */
    title?: string;

    /**
     * Overrides the display icon of the plugin.
     */
    icon?: IconElement;

    /**
     * Overrides the original info loaders of the plugin one by one.
     */
    info?: FrontendPluginInfoOptions;
  }): OverridableFrontendPlugin<TRoutes, TExternalRoutes, TExtensionMap>;
}

/** @public */
export interface FrontendPlugin<
  TRoutes extends { [name in string]: RouteRef | SubRouteRef } = {
    [name in string]: RouteRef | SubRouteRef;
  },
  TExternalRoutes extends { [name in string]: ExternalRouteRef } = {
    [name in string]: ExternalRouteRef;
  },
> {
  readonly $$type: '@backstage/FrontendPlugin';
  /**
   * The plugin ID.
   */
  readonly pluginId: string;
  /**
   * The display title of the plugin, used in page headers and navigation.
   * Falls back to the plugin ID if not provided.
   */
  readonly title?: string;
  /**
   * The display icon of the plugin, used in page headers and navigation.
   */
  readonly icon?: IconElement;
  readonly routes: TRoutes;
  readonly externalRoutes: TExternalRoutes;

  /**
   * Loads the plugin info.
   */
  info(): Promise<FrontendPluginInfo>;
}

/**
 * Options for {@link createFrontendPlugin}.
 *
 * @public
 */
export interface CreateFrontendPluginOptions<
  TId extends string,
  TRoutes extends { [name in string]: RouteRef | SubRouteRef },
  TExternalRoutes extends { [name in string]: ExternalRouteRef },
  TExtensions extends readonly ExtensionDefinition[],
  TTitle extends string | undefined = string | undefined,
  TIf extends FilterPredicate | undefined = FilterPredicate | undefined,
> {
  pluginId: TId;
  /**
   * The display title of the plugin, used in page headers and navigation.
   * Falls back to the plugin ID if not provided.
   */
  title?: TTitle;
  /**
   * The display icon of the plugin, used in page headers and navigation.
   */
  icon?: IconElement;
  routes?: TRoutes;
  externalRoutes?: TExternalRoutes;
  extensions?: TExtensions;
  featureFlags?: FeatureFlagConfig[];
  if?: TIf;
  info?: FrontendPluginInfoOptions;
}

/**
 * Creates a new plugin that can be installed in a Backstage app.
 *
 * @remarks
 *
 * Every plugin is created with a unique ID and a set of extensions
 * that are installed as part of the plugin.
 *
 * For more information on how plugins work, see the
 * {@link https://backstage.io/docs/frontend-system/building-plugins/index | documentation for plugins}
 * in the frontend system documentation.
 *
 * @example
 *
 * ```tsx
 * import { createFrontendPlugin } from '@backstage/frontend-plugin-api';
 *
 * export const examplePlugin = createFrontendPlugin({
 *   pluginId: 'example',
 *   extensions: [
 *     PageBlueprint.make({
 *       path: '/example',
 *       loader: () => import('./ExamplePage').then(m => <m.ExamplePage />),
 *     }),
 *   ],
 * });
 * ```
 *
 * @public
 */
export function createFrontendPlugin<
  TId extends string,
  const TExtensions extends readonly ExtensionDefinition[],
  TRoutes extends { [name in string]: RouteRef | SubRouteRef } = {},
  TExternalRoutes extends { [name in string]: ExternalRouteRef } = {},
  TTitle extends string | undefined = undefined,
  const TIf extends FilterPredicate | undefined = undefined,
>(
  options: CreateFrontendPluginOptions<
    TId,
    TRoutes,
    TExternalRoutes,
    TExtensions,
    TTitle,
    TIf
  > & {
    extensions?: ValidateRouteRefIds<TExtensions, TId>;
  },
): OverridableFrontendPlugin<
  TRoutes,
  TExternalRoutes,
  MakeSortedExtensionsMap<TExtensions[number], TId>,
  {
    pluginId: TId;
    title: TTitle;
    if: TIf;
    extensionIds: {
      -readonly [K in keyof TExtensions]: ResolveExtensionId<
        TExtensions[K],
        TId
      >;
    };
  }
> {
  const pluginId = options.pluginId;

  if (!ID_PATTERN.test(pluginId)) {
    // eslint-disable-next-line no-console
    console.warn(
      `WARNING: The pluginId '${pluginId}' will be invalid soon, please change it to match the pattern ${ID_PATTERN} (letters, digits, and dashes only, starting with a letter)`,
    );
  }

  const { extensions, extensionDefinitionsById } = resolveExtensionDefinitions(
    options.extensions ?? [],
    {
      namespace: pluginId,
      featureType: 'Plugin',
    },
  );

  return OpaqueFrontendPlugin.createInstance('v1', {
    pluginId,
    id: pluginId,
    title: options.title,
    icon: options.icon,
    routes: options.routes ?? ({} as TRoutes),
    externalRoutes: options.externalRoutes ?? ({} as TExternalRoutes),
    featureFlags: options.featureFlags ?? [],
    if: options.if,
    extensions: extensions,
    infoOptions: options.info,

    // This method is overridden when the plugin instance is installed in an app
    async info() {
      throw new Error(
        `Attempted to load plugin info for plugin '${pluginId}', but the plugin instance is not installed in an app`,
      );
    },
    getExtension(id) {
      const ext = extensionDefinitionsById.get(id);
      if (!ext) {
        throw new Error(
          `Attempted to get non-existent extension '${id}' from plugin '${pluginId}'`,
        );
      }
      return ext;
    },
    toString() {
      return `Plugin{id=${pluginId}}`;
    },
    withOverrides(overrides) {
      let ifPredicate: FilterPredicate | undefined = options.if;
      if ('if' in overrides) {
        ifPredicate = overrides.if;
      }
      const overrideExtensions = overrides.extensions ?? [];
      const overrideExtensionEntries = overrideExtensions.map(
        extension =>
          [
            resolveExtensionDefinition(extension, { namespace: pluginId }).id,
            extension,
          ] as const,
      );
      throwOnDuplicateExtensionIds(
        overrideExtensionEntries.map(([id]) => id),
        { namespace: pluginId, featureType: 'Plugin' },
      );
      const overrideExtensionsById = new Map(overrideExtensionEntries);
      // Extensions that override an existing one replace it in place, keeping
      // the original registration order, since the order affects the order of
      // attachments in the app. Remaining extensions are appended at the end.
      const replacedExtensionIds = new Set<string>();
      const mergedExtensions = (options.extensions ?? []).map(extension => {
        const id = resolveExtensionDefinition(extension, {
          namespace: pluginId,
        }).id;
        const overrideExtension = overrideExtensionsById.get(id);
        if (overrideExtension) {
          replacedExtensionIds.add(id);
          return overrideExtension;
        }
        return extension;
      });
      const appendedExtensions = overrideExtensionEntries
        .filter(([id]) => !replacedExtensionIds.has(id))
        .map(([, extension]) => extension);
      return createFrontendPlugin({
        ...options,
        pluginId,
        if: ifPredicate,
        title: overrides.title ?? options.title,
        icon: overrides.icon ?? options.icon,
        extensions: [...mergedExtensions, ...appendedExtensions],
        info: {
          ...options.info,
          ...overrides.info,
        },
      });
    },
  });
}
