/*
 * Copyright 2024 The Backstage Authors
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

import { getTitleTranslation } from '@internal/frontend';
import {
  coreExtensionData,
  createExtensionBlueprint,
  ExtensionBoundary,
  RouteRef,
  TranslationRefTuple,
  translationApiRef,
} from '@backstage/frontend-plugin-api';
import {
  entityContentTitleDataRef,
  entityFilterFunctionDataRef,
  entityFilterExpressionDataRef,
  entityContentGroupDataRef,
  defaultEntityContentGroups,
  entityContentIconDataRef,
} from './extensionData';
import {
  FilterPredicate,
  createZodV4FilterPredicateSchema,
} from '@backstage/filter-predicates';
import { resolveEntityFilterData } from './resolveEntityFilterData';
import { Entity } from '@backstage/catalog-model';
import { ReactElement } from 'react';
import { EntityContentTitle } from './EntityContentTitle';
import { z } from 'zod/v4';

/**
 * @alpha
 * Creates an EntityContent extension.
 */
export const EntityContentBlueprint = createExtensionBlueprint({
  kind: 'entity-content',
  attachTo: { id: 'page:catalog/entity', input: 'contents' },
  output: [
    coreExtensionData.reactElement,
    coreExtensionData.routePath,
    entityContentTitleDataRef,
    coreExtensionData.titleTranslation.optional(),
    coreExtensionData.routeRef.optional(),
    entityFilterFunctionDataRef.optional(),
    entityFilterExpressionDataRef.optional(),
    entityContentGroupDataRef.optional(),
    entityContentIconDataRef.optional(),
  ],
  dataRefs: {
    title: entityContentTitleDataRef,
    titleTranslation: coreExtensionData.titleTranslation,
    filterFunction: entityFilterFunctionDataRef,
    filterExpression: entityFilterExpressionDataRef,
    group: entityContentGroupDataRef,
    icon: entityContentIconDataRef,
  },
  configSchema: {
    path: z.string().optional(),
    title: z.string().optional(),
    filter: z
      .union([z.string(), createZodV4FilterPredicateSchema()])
      .optional(),
    group: z.literal(false).or(z.string()).optional(),
    icon: z.string().optional(),
  },
  *factory(
    params: {
      /**
       * @deprecated Use the `path` param instead.
       */
      defaultPath?: [Error: `Use the 'path' param instead`];
      path: string;
      /**
       * @deprecated Use the `path` param instead.
       */
      defaultTitle?: [Error: `Use the 'title' param instead`];
      /** A plain title or a message reference resolved using the translation API. */
      title: string | TranslationRefTuple<undefined>;
      /**
       * @deprecated Use the `path` param instead.
       */
      defaultGroup?: [Error: `Use the 'group' param instead`];
      group?: keyof typeof defaultEntityContentGroups | (string & {});
      icon?: string | ReactElement;
      loader: () => Promise<JSX.Element>;
      routeRef?: RouteRef;
      filter?: string | FilterPredicate | ((entity: Entity) => boolean);
    },
    { node, config, apis },
  ) {
    // TODO(blam): Remove support for all the `default*` props in the future, this breaks backwards compatibility without it
    // As this is marked as BREAKING ALPHA, it doesn't affect the public API so it falls in range and gets picked
    // up by packages that depend on `catalog-react`.
    const path = config.path ?? params.path ?? params.defaultPath;
    const translation = getTitleTranslation(params.title, config.title);
    const translationApi =
      translation && config.title === undefined
        ? apis.get(translationApiRef)
        : undefined;
    if (translation && config.title === undefined && !translationApi) {
      throw new Error(
        `Translation API (core.translation) is required to resolve title '${translation.ref.id}:${translation.key}'`,
      );
    }
    const title =
      config.title ??
      (typeof params.title === 'object'
        ? translationApi!
            .getTranslation<Record<string, string>>(params.title.ref)
            .t(params.title.key)
        : params.title ?? params.defaultTitle);
    const icon = config.icon ?? params.icon;
    const group = config.group ?? params.group ?? params.defaultGroup;

    // Content at the entity's index route, such as the overview, is what the
    // entity page shows by default, so the entity name already describes it
    // and it adds no segment of its own to the document title
    const isIndex = path.replace(/^\/+|\/+$/g, '') === '';
    let element = ExtensionBoundary.lazy(node, params.loader);
    if (!isIndex) {
      // The title is registered outside the lazy content, so that it is shown
      // while the content loads, and also if it fails to load. Like the tab,
      // it follows the translation when there is one, with the resolved title
      // as the fallback.
      element = (
        <>
          <EntityContentTitle
            node={node}
            title={title}
            translation={translation}
          />
          {element}
        </>
      );
    }
    yield coreExtensionData.reactElement(element);

    yield coreExtensionData.routePath(path);

    yield entityContentTitleDataRef(title);
    if (translation) {
      yield coreExtensionData.titleTranslation(translation);
    }

    if (params.routeRef) {
      yield coreExtensionData.routeRef(params.routeRef);
    }

    yield* resolveEntityFilterData(params.filter, config, node);

    if (group && typeof group === 'string') {
      yield entityContentGroupDataRef(group);
    }
    if (icon) {
      yield entityContentIconDataRef(icon);
    }
  },
});
