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

import {
  createExternalRouteRef,
  createRouteRef,
} from '@backstage/frontend-plugin-api';
import { RouteResolver } from './RouteResolver';
import { createRouteAliasResolver } from './RouteAliasResolver';
import { resolveRouteBindings } from './resolveRouteBindings';
import { ConfigReader } from '@backstage/config';
import { createErrorCollector } from '../wiring/createErrorCollector';

const collector = createErrorCollector();

afterEach(() => {
  const errors = collector.collectErrors();
  if (errors) {
    throw new Error(
      `Unexpected errors: ${errors.map(e => e.message).join(', ')}`,
    );
  }
});

const emptyIds = { routes: new Map(), externalRoutes: new Map() };

describe('resolveRouteBindings', () => {
  it('runs happy path', () => {
    const external = { myRoute: createExternalRouteRef() };
    const ref = createRouteRef();
    const result = resolveRouteBindings(
      ({ bind }) => {
        bind(external, { myRoute: ref });
      },
      new ConfigReader({}),
      emptyIds,
      collector,
    );

    expect(result.get(external.myRoute)).toBe(ref);
  });

  it('reports error on unknown keys', () => {
    const external = { myRoute: createExternalRouteRef() };
    const ref = createRouteRef();
    resolveRouteBindings(
      ({ bind }) => {
        bind(external, { someOtherRoute: ref } as any);
      },
      new ConfigReader({}),
      emptyIds,
      collector,
    );
    expect(collector.collectErrors()).toEqual([
      {
        code: 'ROUTE_NOT_FOUND',
        message: 'Key someOtherRoute is not an existing external route',
        context: { routeId: 'someOtherRoute' },
      },
    ]);
  });

  it('reads bindings from config', () => {
    const mySource = createExternalRouteRef();
    const myTarget = createRouteRef();
    const result = resolveRouteBindings(
      () => {},
      new ConfigReader({
        app: { routes: { bindings: { mySource: 'myTarget' } } },
      }),
      {
        routes: new Map([['myTarget', myTarget]]),
        externalRoutes: new Map([['mySource', mySource]]),
      },
      collector,
    );

    expect(result.get(mySource)).toBe(myTarget);
  });

  it('prioritizes callback routes over config', () => {
    const mySource = createExternalRouteRef();
    const myTarget = createRouteRef();

    expect(
      resolveRouteBindings(
        ({ bind }) => {
          bind({ mySource }, { mySource: false });
        },
        new ConfigReader({
          app: { routes: { bindings: { mySource: 'myTarget' } } },
        }),
        {
          routes: new Map([['myTarget', myTarget]]),
          externalRoutes: new Map([['mySource', mySource]]),
        },
        collector,
      ).get(mySource),
    ).toBe(undefined);

    expect(
      resolveRouteBindings(
        ({ bind }) => {
          bind({ mySource }, { mySource: myTarget });
        },
        new ConfigReader({
          app: { routes: { bindings: { mySource: false } } },
        }),
        {
          routes: new Map([['myTarget', myTarget]]),
          externalRoutes: new Map([['mySource', mySource]]),
        },
        collector,
      ).get(mySource),
    ).toBe(myTarget);
  });

  it('reports errors on invalid config', () => {
    expect(() =>
      resolveRouteBindings(
        () => {},
        new ConfigReader({ app: { routes: { bindings: 'derp' } } }),
        emptyIds,
        collector,
      ),
    ).toThrow(
      "Invalid type in config for key 'app.routes.bindings' in 'mock-config', got string, wanted object",
    );

    resolveRouteBindings(
      () => {},
      new ConfigReader({ app: { routes: { bindings: { mySource: true } } } }),
      emptyIds,
      collector,
    );
    expect(collector.collectErrors()).toEqual([
      {
        code: 'ROUTE_BINDING_INVALID_VALUE',
        message:
          "Invalid config at app.routes.bindings['mySource'], value must be a non-empty string or false",
        context: { routeId: 'mySource' },
      },
    ]);

    resolveRouteBindings(
      () => {},
      new ConfigReader({
        app: { routes: { bindings: { mySource: 'myTarget' } } },
      }),
      emptyIds,
      collector,
    );
    expect(collector.collectErrors()).toEqual([
      {
        code: 'ROUTE_NOT_FOUND',
        message:
          "Invalid config at app.routes.bindings, 'mySource' is not a valid external route",
        context: { routeId: 'mySource' },
      },
    ]);

    resolveRouteBindings(
      () => {},
      new ConfigReader({
        app: { routes: { bindings: { mySource: 'myTarget' } } },
      }),
      {
        ...emptyIds,
        externalRoutes: new Map([['mySource', createExternalRouteRef()]]),
      },
      collector,
    );
    expect(collector.collectErrors()).toEqual([
      {
        code: 'ROUTE_NOT_FOUND',
        message:
          "Invalid config at app.routes.bindings['mySource'], 'myTarget' is not a valid route",
        context: { routeId: 'myTarget' },
      },
    ]);
  });

  it('can ignore missing config routes while preserving valid bindings and value validation', () => {
    let result = resolveRouteBindings(
      () => {},
      new ConfigReader({
        app: {
          routes: {
            bindings: {
              'catalog.viewTechDoc': 'techdocs.docRoot',
              'org.catalogIndex': 'catalog.catalogIndex',
            },
          },
        },
      }),
      emptyIds,
      collector,
      { ignoreMissingRouteBindings: true },
    );

    expect(result.size).toBe(0);
    expect(collector.collectErrors()).toBeUndefined();

    const mySource = createExternalRouteRef();
    const otherSource = createExternalRouteRef();
    const myTarget = createRouteRef();
    result = resolveRouteBindings(
      () => {},
      new ConfigReader({
        app: {
          routes: {
            bindings: {
              mySource: 'myTarget',
              otherSource: 'missingTarget',
              missingSource: 'missingTarget',
              invalidSource: true,
            },
          },
        },
      }),
      {
        routes: new Map([['myTarget', myTarget]]),
        externalRoutes: new Map([
          ['mySource', mySource],
          ['otherSource', otherSource],
        ]),
      },
      collector,
      { ignoreMissingRouteBindings: true },
    );

    expect(result.get(mySource)).toBe(myTarget);
    expect(result.has(otherSource)).toBe(false);
    expect(collector.collectErrors()).toEqual([
      {
        code: 'ROUTE_BINDING_INVALID_VALUE',
        message:
          "Invalid config at app.routes.bindings['invalidSource'], value must be a non-empty string or false",
        context: { routeId: 'invalidSource' },
      },
    ]);
  });

  it('can have default targets, but at the lowest priority', () => {
    const source = createExternalRouteRef({ defaultTarget: 'target1' });
    const target1 = createRouteRef();
    const target2 = createRouteRef();
    const routesById = {
      routes: new Map([
        ['target1', target1],
        ['target2', target2],
      ]),
      externalRoutes: new Map([['source', source]]),
    };

    // defaultTarget wins only if no bind or config matches
    let result = resolveRouteBindings(
      () => {},
      new ConfigReader({}),
      routesById,
      collector,
    );

    expect(result.get(source)).toBe(target1);

    // config wins over defaultTarget
    result = resolveRouteBindings(
      () => {},
      new ConfigReader({
        app: { routes: { bindings: { source: 'target2' } } },
      }),
      routesById,
      collector,
    );

    expect(result.get(source)).toBe(target2);

    // bind wins over defaultTarget
    result = resolveRouteBindings(
      ({ bind }) => {
        bind({ a: source }, { a: target2 });
      },
      new ConfigReader({}),
      routesById,
      collector,
    );

    expect(result.get(source)).toBe(target2);
  });

  it('honors disabled defaults through resolution while preserving explicit bindings', () => {
    const source = createExternalRouteRef({ defaultTarget: 'target' });
    const target = createRouteRef();
    const routesById = {
      routes: new Map([['target', target]]),
      externalRoutes: new Map([['source', source]]),
    };
    for (const scenario of [
      'default',
      'config',
      'code',
      'disable-first',
      'disable-last',
    ] as const) {
      const bindings = resolveRouteBindings(
        ({ bind }) => {
          if (scenario === 'code' || scenario === 'disable-first') {
            bind({ source }, { source: false });
          }
          if (scenario === 'disable-first' || scenario === 'disable-last') {
            bind({ source }, { source: target });
          }
          if (scenario === 'disable-last') {
            bind({ source }, { source: false });
          }
        },
        new ConfigReader(
          scenario === 'config'
            ? { app: { routes: { bindings: { source: false } } } }
            : {},
        ),
        routesById,
        collector,
      );
      const resolver = new RouteResolver(
        new Map([[target, '/target']]),
        new Map(),
        [],
        bindings,
        '',
        createRouteAliasResolver(routesById),
        routesById.routes,
      );
      expect({ scenario, path: resolver.resolve(source)?.() }).toEqual({
        scenario,
        path:
          scenario === 'code' || scenario === 'config' ? undefined : '/target',
      });
    }
  });
});
