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

import { ApiBlueprint } from '../blueprints/ApiBlueprint';
import { PageBlueprint } from '../blueprints/PageBlueprint';
import { SubPageBlueprint } from '../blueprints/SubPageBlueprint';
import { createApiRef } from '../apis';
import { createRouteRef, RouteRef } from '../routing';
import { ExtensionDefinition } from './createExtension';
import { createFrontendPlugin } from './createFrontendPlugin';
import { z } from 'zod/v4';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B
  ? 1
  : 2
  ? true
  : false;

type LiteralsOf<T> = T extends ExtensionDefinition<infer P>
  ? P['literals']
  : never;

const routeRef = createRouteRef();
const dynamicPath: string = String('/dynamic');

const page = PageBlueprint.make({
  params: {
    path: '/lazy-demo',
    title: 'Lazy Demo',
    routeRef,
    loader: async () => null as any,
  },
});

const rootRouteRef = createRouteRef({ extensionId: 'lazy-demo.root' });
const pageWithRouteId = PageBlueprint.make({
  name: 'with-id',
  params: { path: '/with-id', routeRef: rootRouteRef },
});

const dynamicPage = PageBlueprint.make({
  name: 'dynamic',
  disabled: true,
  if: { $all: [{ featureFlag: 'demo' }] },
  params: { path: dynamicPath, icon: null as any },
});

const subPage = SubPageBlueprint.make({
  attachTo: { id: 'page:lazy-demo', input: 'pages' },
  name: 'overview',
  params: {
    path: 'overview',
    title: 'Overview',
    loader: async () => null as any,
  },
});

const inputSubPage = SubPageBlueprint.make({
  attachTo: page.inputs.pages,
  name: 'settings',
  params: {
    path: 'settings',
    title: 'Settings',
    loader: async () => null as any,
  },
});

const testApiRef = createApiRef<{ x: string }>().with({ id: 'test.api' });
const depApiRef = createApiRef<{ y: string }>().with({ id: 'test.dep' });
const api = ApiBlueprint.make({
  params: defineParams =>
    defineParams({
      api: testApiRef,
      deps: { dep: depApiRef },
      factory: ({ dep }) => ({ x: dep.y }),
    }),
});
const lazyApiRef = createApiRef<Promise<{ x: string }>>().with({
  id: 'test.lazy',
});
const lazyApi = ApiBlueprint.make({
  name: 'lazy',
  params: defineParams =>
    defineParams({
      api: lazyApiRef,
      deps: {},
      factory: async () => ({ x: 'lazy' }),
    }),
});

// An API that may be a promise counts as one
const maybeLazyApiRef = createApiRef<
  { x: string } | Promise<{ x: string }>
>().with({
  id: 'test.maybe-lazy',
});
const maybeLazyApi = ApiBlueprint.make({
  name: 'maybe-lazy',
  params: defineParams =>
    defineParams({
      api: maybeLazyApiRef,
      deps: {},
      factory: () => ({ x: 'eager' }),
    }),
});

const plugin = createFrontendPlugin({
  pluginId: 'lazy-demo',
  title: 'Lazy Demo',
  extensions: [subPage, page, dynamicPage],
});
const pluginFromVariable = createFrontendPlugin({
  pluginId: 'lazy-demo',
  extensions: [page, subPage] as ExtensionDefinition[],
});

PageBlueprint.make({
  // @ts-expect-error unknown params are still rejected
  params: { path: '/x', bogus: 1 },
});

PageBlueprint.make({
  // @ts-expect-error params of the wrong type are still rejected
  params: { path: 1 },
});

// Extra props on params held in a variable are allowed, as before
const prebuiltParams = { path: '/prebuilt', extra: 1 };
PageBlueprint.make({ params: prebuiltParams });

const constParams = { path: '/prebuilt', extra: 1 } as const;
PageBlueprint.make({
  // @ts-expect-error behavior change: extra props on a readonly params
  // variable, such as one declared `as const`, were previously allowed
  params: constParams,
});

// A route ref ID must match the ID of the extension that it is passed to
const scorecardRouteRef = createRouteRef({
  extensionId: 'page:lazy-scorecard',
});
const checksRouteRef = createRouteRef({
  extensionId: 'sub-page:lazy-scorecard/checks',
});
const scorecardPage = PageBlueprint.make({
  params: { path: '/scorecard', routeRef: scorecardRouteRef },
});
const checksSubPage = SubPageBlueprint.make({
  name: 'checks',
  params: {
    path: 'checks',
    title: 'Checks',
    routeRef: checksRouteRef,
    loader: async () => null as any,
  },
});
// These only check types, so the plugins are never created
const checkRouteRefIds = () => {
  createFrontendPlugin({
    pluginId: 'lazy-scorecard',
    extensions: [scorecardPage, checksSubPage, dynamicPage],
  });
  createFrontendPlugin({
    pluginId: 'lazy-scorecard',
    extensions: [
      // @ts-expect-error the route ref ID does not match the page ID
      PageBlueprint.make({
        params: { path: '/x', routeRef: rootRouteRef },
      }),
    ],
  });
  const otherSubPage = SubPageBlueprint.make({
    name: 'other',
    params: {
      path: 'other',
      title: 'Other',
      routeRef: checksRouteRef,
      loader: async () => null as any,
    },
  });
  createFrontendPlugin({
    pluginId: 'lazy-scorecard',
    // @ts-expect-error the route ref ID does not match the sub-page ID
    extensions: [scorecardPage, otherSubPage],
  });
  // Extensions that are created inline in the plugin are checked too
  createFrontendPlugin({
    pluginId: 'lazy-scorecard',
    extensions: [
      scorecardPage,
      // @ts-expect-error the route ref ID does not match the inline sub-page ID
      SubPageBlueprint.make({
        name: 'other',
        params: {
          path: 'other',
          title: 'Other',
          routeRef: checksRouteRef,
          loader: async () => null as any,
        },
      }),
    ],
  });
  // Not checked when the extensions are not literal
  createFrontendPlugin({
    pluginId: 'lazy-scorecard',
    extensions: [pageWithRouteId] as ExtensionDefinition[],
  });
};

const inlineNamedPlugin = createFrontendPlugin({
  pluginId: 'lazy-scorecard',
  extensions: [
    PageBlueprint.make({ name: 'a', params: { path: '/a' } }),
    SubPageBlueprint.make({
      name: 'b',
      params: {
        path: 'b',
        title: 'B',
        loader: async () => null as any,
      },
    }),
  ],
});

const overridePage = PageBlueprint.makeWithOverrides({
  name: 'override',
  configSchema: { height: z.number() },
  factory(originalFactory) {
    return originalFactory({
      path: '/override',
      routeRef: rootRouteRef,
      loader: async () => null as any,
    });
  },
});
const generatorPage = PageBlueprint.makeWithOverrides({
  name: 'generator',
  *factory(originalFactory) {
    yield* originalFactory({ path: '/generator' });
  },
});
const contextPage = PageBlueprint.makeWithOverrides({
  name: 'context',
  factory(originalFactory, { config }) {
    return originalFactory({ path: '/context' }, { config });
  },
});
const conditionalPage = PageBlueprint.makeWithOverrides({
  name: 'conditional',
  factory(originalFactory, { config }) {
    return config.path
      ? originalFactory({ path: '/a' })
      : originalFactory({ path: '/b', title: 'B' });
  },
});
const overrideApi = ApiBlueprint.makeWithOverrides({
  name: 'override',
  factory(originalFactory) {
    return originalFactory(defineParams =>
      defineParams({
        api: lazyApiRef,
        deps: {},
        factory: async () => ({ x: 'lazy' }),
      }),
    );
  },
});

type PluginLiteralsOf<T> = T extends { literals?: infer L } ? L : never;

describe('ExtensionDefinitionLiterals', () => {
  it('captures literal values in the types of extensions and plugins', () => {
    const checks: [
      Equal<
        LiteralsOf<typeof page>,
        {
          params: { path: '/lazy-demo'; title: 'Lazy Demo' };
          paramKeys: 'path' | 'title' | 'routeRef' | 'loader';
          paramsCallback: undefined;
          attachTo: undefined;
          disabled: undefined;
          if: undefined;
        }
      >,
      // A route ref is only recorded if it was created with an ID
      Equal<
        LiteralsOf<typeof pageWithRouteId>['params'],
        { path: '/with-id'; routeRef: { id: 'lazy-demo.root' } }
      >,
      Equal<
        typeof rootRouteRef,
        RouteRef<undefined> & { readonly I: 'lazy-demo.root' }
      >,
      Equal<typeof routeRef, RouteRef<undefined>>,
      Equal<LiteralsOf<typeof dynamicPage>['params'], {}>,
      Equal<LiteralsOf<typeof dynamicPage>['paramKeys'], 'path' | 'icon'>,
      Equal<LiteralsOf<typeof dynamicPage>['disabled'], true>,
      Equal<
        LiteralsOf<typeof dynamicPage>['if'],
        { readonly $all: [{ readonly featureFlag: 'demo' }] }
      >,
      Equal<
        LiteralsOf<typeof subPage>['attachTo'],
        { id: 'page:lazy-demo'; input: 'pages' }
      >,
      Equal<LiteralsOf<typeof inputSubPage>['attachTo'], unknown>,
      Equal<
        LiteralsOf<typeof api>['paramsCallback'],
        { apiRefId: 'test.api'; apiIsPromise: false; deps: { dep: 'test.dep' } }
      >,
      Equal<
        LiteralsOf<typeof lazyApi>['paramsCallback'],
        { apiRefId: 'test.lazy'; apiIsPromise: true; deps: {} }
      >,
      Equal<
        PluginLiteralsOf<typeof plugin>,
        {
          pluginId: 'lazy-demo';
          title: 'Lazy Demo';
          if: undefined;
          extensionIds: [
            'sub-page:lazy-demo/overview',
            'page:lazy-demo',
            'page:lazy-demo/dynamic',
          ];
        }
      >,
      Equal<
        NonNullable<PluginLiteralsOf<typeof inlineNamedPlugin>>['extensionIds'],
        ['page:lazy-scorecard/a', 'sub-page:lazy-scorecard/b']
      >,
      Equal<
        NonNullable<
          PluginLiteralsOf<typeof pluginFromVariable>
        >['extensionIds'],
        never[]
      >,
      Equal<
        LiteralsOf<typeof overridePage>,
        {
          params: { path: '/override'; routeRef: { id: 'lazy-demo.root' } };
          paramKeys: 'path' | 'routeRef' | 'loader';
          paramsCallback: undefined;
          attachTo: undefined;
          disabled: undefined;
          if: undefined;
          overrides: {
            configKeys: 'height';
            output: false;
            originalParams: true;
          };
        }
      >,
      // The params are unknown unless the factory returns the result of
      // the original factory, called without a context
      Equal<
        NonNullable<LiteralsOf<typeof generatorPage>['overrides']>,
        { configKeys: never; output: false; originalParams: false }
      >,
      Equal<LiteralsOf<typeof generatorPage>['params'], undefined>,
      Equal<
        NonNullable<
          LiteralsOf<typeof contextPage>['overrides']
        >['originalParams'],
        false
      >,
      Equal<
        LiteralsOf<typeof conditionalPage>['params'],
        { path: '/a' } | { path: '/b'; title: 'B' }
      >,
      Equal<
        LiteralsOf<typeof maybeLazyApi>['paramsCallback'],
        { apiRefId: 'test.maybe-lazy'; apiIsPromise: true; deps: {} }
      >,
      Equal<
        LiteralsOf<typeof overrideApi>['paramsCallback'],
        { apiRefId: 'test.lazy'; apiIsPromise: true; deps: {} }
      >,
    ] = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(checks.every(Boolean)).toBe(true);
    expect(typeof checkRouteRefIds).toBe('function');
  });
});
