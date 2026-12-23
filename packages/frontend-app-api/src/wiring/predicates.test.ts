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

import {
  configApiRef,
  featureFlagsApiRef,
  type ConfigApi,
  type FeatureFlagsApi,
} from '@backstage/frontend-plugin-api';
import { ConfigReader } from '@backstage/config';
import {
  evaluateFilterPredicate,
  type FilterPredicate,
} from '@backstage/filter-predicates';
import type {
  EvaluatePermissionRequest,
  EvaluatePermissionResponse,
} from '@backstage/plugin-permission-common';
import {
  collectPredicateReferences,
  createPredicateContextLoader,
  localPermissionApiRef,
} from './predicates';

function makeFeatureFlagsApi(activeFlags: string[] = []): FeatureFlagsApi {
  return {
    registerFlag: jest.fn(),
    getRegisteredFlags: () => [],
    isActive: (name: string) => activeFlags.includes(name),
    save: jest.fn(),
  };
}

type MinimalPermissionApi = {
  authorize(
    request: EvaluatePermissionRequest,
  ): Promise<EvaluatePermissionResponse>;
};

function makePermissionApi(
  handler: (
    req: EvaluatePermissionRequest,
  ) => Promise<EvaluatePermissionResponse>,
): MinimalPermissionApi {
  return { authorize: handler };
}

function makeAllowPermissionApi(allowedNames: string[]): MinimalPermissionApi {
  return makePermissionApi(async req => ({
    result: allowedNames.includes(req.permission.name) ? 'ALLOW' : 'DENY',
  }));
}

function responseError(status: number) {
  return Object.assign(new Error(`Request failed with status ${status}`), {
    name: 'ResponseError',
    response: { status },
  });
}

function makeApiHolder(
  featureFlagsApi?: FeatureFlagsApi,
  permissionApi?: MinimalPermissionApi,
  configApi?: ConfigApi,
) {
  return {
    get(ref: { id: string }) {
      if (ref.id === featureFlagsApiRef.id) return featureFlagsApi as any;
      if (ref.id === localPermissionApiRef.id) return permissionApi as any;
      if (ref.id === configApiRef.id) return configApi as any;
      return undefined;
    },
  };
}

describe('collectPredicateReferences', () => {
  it('returns empty arrays when no nodes have predicates', () => {
    const result = collectPredicateReferences([
      { spec: {} },
      { spec: { if: undefined } },
    ]);
    expect(result).toEqual({
      featureFlags: [],
      permissions: [],
      config: [],
    });
  });

  it('collects feature flag names from $contains expressions', () => {
    const result = collectPredicateReferences([
      { spec: { if: { featureFlags: { $contains: 'my-flag' } } } },
    ]);
    expect(result.featureFlags).toEqual(['my-flag']);
    expect(result.permissions).toEqual([]);
  });

  it('collects permission names from $contains expressions', () => {
    const result = collectPredicateReferences([
      { spec: { if: { permissions: { $contains: 'catalog.entity.read' } } } },
    ]);
    expect(result.permissions).toEqual(['catalog.entity.read']);
    expect(result.featureFlags).toEqual([]);
  });

  it('collects permission names with #action suffix', () => {
    const result = collectPredicateReferences([
      {
        spec: {
          if: { permissions: { $contains: 'catalog.entity.read#read' } },
        },
      },
    ]);
    expect(result.permissions).toEqual(['catalog.entity.read#read']);
  });

  it('collects config paths from config.* keys', () => {
    const result = collectPredicateReferences([
      { spec: { if: { 'config.app.title': 'Backstage' } } },
      {
        spec: {
          if: {
            $all: [
              { 'config.myPlugin.enabled': true },
              { $not: { 'config.myPlugin.legacy': { $exists: true } } },
              {
                $any: [
                  { 'config.app.title': 'Other' },
                  { featureFlags: { $contains: 'my-flag' } },
                ],
              },
            ],
          },
        },
      },
      // Neither of these names a config path
      { spec: { if: { config: true, 'config.': true } as any } },
    ]);
    expect(result.config).toEqual([
      'app.title',
      'myPlugin.enabled',
      'myPlugin.legacy',
    ]);
    expect(result.featureFlags).toEqual(['my-flag']);
  });

  it('deduplicates names across multiple nodes', () => {
    const result = collectPredicateReferences([
      { spec: { if: { featureFlags: { $contains: 'flag-a' } } } },
      { spec: { if: { featureFlags: { $contains: 'flag-a' } } } },
      { spec: { if: { featureFlags: { $contains: 'flag-b' } } } },
    ]);
    expect(result.featureFlags).toEqual(['flag-a', 'flag-b']);
  });

  it('collects names from $all predicate', () => {
    const result = collectPredicateReferences([
      {
        spec: {
          if: {
            $all: [
              { featureFlags: { $contains: 'flag-a' } },
              { permissions: { $contains: 'my.permission' } },
            ],
          },
        },
      },
    ]);
    expect(result.featureFlags).toEqual(['flag-a']);
    expect(result.permissions).toEqual(['my.permission']);
  });

  it('collects names from $any predicate', () => {
    const result = collectPredicateReferences([
      {
        spec: {
          if: {
            $any: [
              { featureFlags: { $contains: 'flag-x' } },
              { featureFlags: { $contains: 'flag-y' } },
            ],
          },
        },
      },
    ]);
    expect(result.featureFlags).toEqual(['flag-x', 'flag-y']);
  });

  it('collects names from $not predicate', () => {
    const result = collectPredicateReferences([
      {
        spec: {
          if: {
            $not: { permissions: { $contains: 'admin.access' } },
          },
        },
      },
    ]);
    expect(result.permissions).toEqual(['admin.access']);
  });

  it('collects names from deeply nested predicates', () => {
    const result = collectPredicateReferences([
      {
        spec: {
          if: {
            $all: [
              { featureFlags: { $contains: 'outer-flag' } },
              {
                $any: [
                  { $not: { permissions: { $contains: 'deep.permission' } } },
                  { featureFlags: { $contains: 'inner-flag' } },
                ],
              },
            ],
          },
        },
      },
    ]);
    expect(result.featureFlags).toEqual(['outer-flag', 'inner-flag']);
    expect(result.permissions).toEqual(['deep.permission']);
  });
});

describe('createPredicateContextLoader', () => {
  describe('getImmediate', () => {
    it('returns context synchronously when there are no permission references', () => {
      const loader = createPredicateContextLoader({
        apis: makeApiHolder(makeFeatureFlagsApi(['active-flag'])),
        predicateReferences: {
          featureFlags: ['active-flag', 'inactive-flag'],
          permissions: [],
          config: [],
        },
      });

      expect(loader.getImmediate()).toEqual({
        featureFlags: ['active-flag'],
        permissions: [],
        config: {},
      });
    });

    it('returns context synchronously when permissions are referenced but the permission API is absent', () => {
      const loader = createPredicateContextLoader({
        apis: makeApiHolder(makeFeatureFlagsApi()),
        predicateReferences: {
          featureFlags: [],
          permissions: ['some.permission'],
          config: [],
        },
      });

      expect(loader.getImmediate()).toEqual({
        featureFlags: [],
        permissions: [],
        config: {},
      });
    });

    it('returns undefined when the permission API is present and permissions are referenced', () => {
      const loader = createPredicateContextLoader({
        apis: makeApiHolder(makeFeatureFlagsApi(), makeAllowPermissionApi([])),
        predicateReferences: {
          featureFlags: [],
          permissions: ['some.permission'],
          config: [],
        },
      });

      expect(loader.getImmediate()).toBeUndefined();
    });

    it('returns context synchronously when no feature flags API is available', () => {
      const loader = createPredicateContextLoader({
        apis: makeApiHolder(undefined, undefined),
        predicateReferences: {
          featureFlags: ['flag'],
          permissions: [],
          config: [],
        },
      });

      expect(loader.getImmediate()).toEqual({
        featureFlags: [],
        permissions: [],
        config: {},
      });
    });
  });

  describe('config', () => {
    const configApi = new ConfigReader({
      myPlugin: { enabled: true, disabled: false, mode: 'beta' },
    });

    function contextFor(config: string[], activeFlags: string[] = []) {
      return createPredicateContextLoader({
        apis: makeApiHolder(
          makeFeatureFlagsApi(activeFlags),
          undefined,
          configApi,
        ),
        predicateReferences: {
          featureFlags: activeFlags,
          permissions: [],
          config,
        },
      }).getImmediate()!;
    }

    it('reads only referenced config paths, synchronously', () => {
      expect(
        contextFor(['myPlugin.enabled', 'myPlugin.disabled', 'missing.key']),
      ).toEqual({
        featureFlags: [],
        permissions: [],
        config: { 'myPlugin.enabled': true, 'myPlugin.disabled': false },
      });
    });

    it('returns no config values without a config API', () => {
      const loader = createPredicateContextLoader({
        apis: makeApiHolder(makeFeatureFlagsApi()),
        predicateReferences: {
          featureFlags: [],
          permissions: [],
          config: ['myPlugin.enabled'],
        },
      });
      expect(loader.getImmediate()?.config).toEqual({});
    });

    it('includes config values in the loaded context', async () => {
      const loader = createPredicateContextLoader({
        apis: makeApiHolder(
          makeFeatureFlagsApi(),
          makeAllowPermissionApi(['allowed.permission']),
          configApi,
        ),
        predicateReferences: {
          featureFlags: [],
          permissions: ['allowed.permission'],
          config: ['myPlugin.mode'],
        },
      });
      await expect(loader.load()).resolves.toEqual({
        featureFlags: [],
        permissions: ['allowed.permission'],
        config: { 'myPlugin.mode': 'beta' },
      });
    });

    it.each<[FilterPredicate, boolean]>([
      [{ 'config.myPlugin.enabled': true }, true],
      [{ 'config.myPlugin.enabled': false }, false],
      [{ 'config.myPlugin.disabled': true }, false],
      [{ 'config.myPlugin.disabled': false }, true],
      [{ 'config.myPlugin.missing': true }, false],
      [{ 'config.myPlugin.missing': false }, false],
      [{ $not: { 'config.myPlugin.missing': true } }, true],
      [{ 'config.myPlugin.enabled': { $exists: true } }, true],
      [{ 'config.myPlugin.missing': { $exists: true } }, false],
      [{ 'config.myPlugin.missing': { $exists: false } }, true],
      [{ 'config.myPlugin.mode': 'beta' }, true],
      [{ 'config.myPlugin.mode': { $in: ['alpha', 'beta'] } }, true],
      [
        {
          $any: [
            { 'config.myPlugin.missing': true },
            { 'config.myPlugin.enabled': true },
          ],
        },
        true,
      ],
      [
        {
          $any: [
            { 'config.myPlugin.missing': true },
            { 'config.myPlugin.disabled': true },
          ],
        },
        false,
      ],
    ])('evaluates %j to %s', (predicate, expected) => {
      const references = collectPredicateReferences([
        { spec: { if: predicate } },
      ]);
      expect(
        evaluateFilterPredicate(predicate, contextFor(references.config)),
      ).toBe(expected);
    });

    it('combines config with feature flags and permissions', async () => {
      const predicate: FilterPredicate = {
        $all: [
          { 'config.myPlugin.enabled': true },
          { featureFlags: { $contains: 'active-flag' } },
          { permissions: { $contains: 'allowed.permission' } },
        ],
      };
      const loaderFor = (allowed: string[], flags: string[]) =>
        createPredicateContextLoader({
          apis: makeApiHolder(
            makeFeatureFlagsApi(flags),
            makeAllowPermissionApi(allowed),
            configApi,
          ),
          predicateReferences: collectPredicateReferences([
            { spec: { if: predicate } },
          ]),
        });

      const allowed = await loaderFor(
        ['allowed.permission'],
        ['active-flag'],
      ).load();
      expect(evaluateFilterPredicate(predicate, allowed)).toBe(true);

      const noFlag = await loaderFor(['allowed.permission'], []).load();
      expect(evaluateFilterPredicate(predicate, noFlag)).toBe(false);

      const denied = await loaderFor([], ['active-flag']).load();
      expect(evaluateFilterPredicate(predicate, denied)).toBe(false);
    });
  });

  describe('load', () => {
    it('returns only active feature flags when there are no permissions', async () => {
      const loader = createPredicateContextLoader({
        apis: makeApiHolder(makeFeatureFlagsApi(['enabled'])),
        predicateReferences: {
          featureFlags: ['enabled', 'disabled'],
          permissions: [],
          config: [],
        },
      });

      await expect(loader.load()).resolves.toEqual({
        featureFlags: ['enabled'],
        permissions: [],
        config: {},
      });
    });

    it('returns allowed permissions', async () => {
      const loader = createPredicateContextLoader({
        apis: makeApiHolder(
          makeFeatureFlagsApi(),
          makeAllowPermissionApi(['catalog.entity.read']),
        ),
        predicateReferences: {
          featureFlags: [],
          permissions: ['catalog.entity.read', 'catalog.entity.delete'],
          config: [],
        },
      });

      const result = await loader.load();
      expect(result.permissions).toEqual(['catalog.entity.read']);
    });

    it('passes permission name and action attributes for permission#action names', async () => {
      const authorizeRequests: EvaluatePermissionRequest[] = [];
      const permissionApi = makePermissionApi(async req => {
        authorizeRequests.push(req);
        return { result: 'ALLOW' };
      });

      const loader = createPredicateContextLoader({
        apis: makeApiHolder(makeFeatureFlagsApi(), permissionApi),
        predicateReferences: {
          featureFlags: [],
          permissions: ['catalog.entity.read#read'],
          config: [],
        },
      });

      await loader.load();

      expect(authorizeRequests).toHaveLength(1);
      expect(authorizeRequests[0].permission).toEqual({
        name: 'catalog.entity.read',
        type: 'basic',
        attributes: { action: 'read' },
      });
    });

    it('passes empty attributes for plain permission names without action', async () => {
      const authorizeRequests: EvaluatePermissionRequest[] = [];
      const permissionApi = makePermissionApi(async req => {
        authorizeRequests.push(req);
        return { result: 'ALLOW' };
      });

      const loader = createPredicateContextLoader({
        apis: makeApiHolder(makeFeatureFlagsApi(), permissionApi),
        predicateReferences: {
          featureFlags: [],
          permissions: ['catalog.entity.read'],
          config: [],
        },
      });

      await loader.load();

      expect(authorizeRequests[0].permission).toEqual({
        name: 'catalog.entity.read',
        type: 'basic',
        attributes: {},
      });
    });

    it('returns the permission#action name in the allowed set (not the split name)', async () => {
      const loader = createPredicateContextLoader({
        apis: makeApiHolder(
          makeFeatureFlagsApi(),
          makeAllowPermissionApi(['catalog.entity.read']),
        ),
        predicateReferences: {
          featureFlags: [],
          permissions: ['catalog.entity.read#read'],
          config: [],
        },
      });

      const result = await loader.load();
      expect(result.permissions).toEqual(['catalog.entity.read#read']);
    });

    it('throws a ForwardedError when the permission API rejects', async () => {
      const permissionApi = makePermissionApi(async () => {
        throw responseError(403);
      });

      const loader = createPredicateContextLoader({
        apis: makeApiHolder(makeFeatureFlagsApi(), permissionApi),
        predicateReferences: {
          featureFlags: [],
          permissions: ['any.permission'],
          config: [],
        },
      });

      await expect(loader.load()).rejects.toThrow(
        'Failed to authorize extension permissions',
      );
    });

    describe('retries', () => {
      beforeEach(() => {
        jest.useFakeTimers();
      });

      afterEach(() => {
        jest.useRealTimers();
      });

      function loaderWith(permissionApi: MinimalPermissionApi) {
        return createPredicateContextLoader({
          apis: makeApiHolder(makeFeatureFlagsApi(), permissionApi),
          predicateReferences: {
            featureFlags: [],
            permissions: ['any.permission'],
            config: [],
          },
        });
      }

      it('retries network failures', async () => {
        const authorize = jest
          .fn()
          .mockRejectedValueOnce(new TypeError('Failed to fetch'))
          .mockResolvedValueOnce({ result: 'ALLOW' });

        const result = loaderWith({ authorize }).load();
        await jest.advanceTimersByTimeAsync(500);

        await expect(result).resolves.toEqual({
          featureFlags: [],
          permissions: ['any.permission'],
          config: {},
        });
        expect(authorize).toHaveBeenCalledTimes(2);
      });

      it('retries server errors', async () => {
        const authorize = jest
          .fn()
          .mockRejectedValueOnce(responseError(503))
          .mockRejectedValueOnce(responseError(500))
          .mockResolvedValueOnce({ result: 'DENY' });

        const result = loaderWith({ authorize }).load();
        await jest.advanceTimersByTimeAsync(1500);

        await expect(result).resolves.toEqual({
          featureFlags: [],
          permissions: [],
          config: {},
        });
        expect(authorize).toHaveBeenCalledTimes(3);
      });

      it('gives up after the last retry', async () => {
        const authorize = jest.fn().mockRejectedValue(responseError(503));

        const result = loaderWith({ authorize })
          .load()
          .catch(error => error);
        await jest.advanceTimersByTimeAsync(15_500);

        expect(await result).toEqual(
          expect.objectContaining({
            message: expect.stringContaining(
              'Failed to authorize extension permissions',
            ),
          }),
        );
        expect(authorize).toHaveBeenCalledTimes(6);
      });

      it('does not retry errors parsing or validating the response', async () => {
        const parseError = new SyntaxError('Unexpected token < in JSON');
        const validationError = Object.assign(new Error('Invalid input'), {
          name: 'ZodError',
        });
        for (const error of [parseError, validationError]) {
          const authorize = jest.fn().mockRejectedValue(error);

          await expect(loaderWith({ authorize }).load()).rejects.toThrow(
            'Failed to authorize extension permissions',
          );
          expect(authorize).toHaveBeenCalledTimes(1);
        }
      });

      it('does not retry client errors', async () => {
        const authorize = jest.fn().mockRejectedValue(responseError(401));

        await expect(loaderWith({ authorize }).load()).rejects.toThrow(
          'Failed to authorize extension permissions',
        );
        expect(authorize).toHaveBeenCalledTimes(1);
      });
    });

    it('throws on invalid permission names with more than one # separator', async () => {
      const loader = createPredicateContextLoader({
        apis: makeApiHolder(makeFeatureFlagsApi(), makeAllowPermissionApi([])),
        predicateReferences: {
          featureFlags: [],
          permissions: ['catalog.entity.read#read#extra'],
          config: [],
        },
      });

      await expect(loader.load()).rejects.toThrow(
        'Invalid permission name: catalog.entity.read#read#extra',
      );
    });

    it('returns empty permissions when no permission API is registered', async () => {
      const loader = createPredicateContextLoader({
        apis: makeApiHolder(makeFeatureFlagsApi(['active'])),
        predicateReferences: {
          featureFlags: ['active'],
          permissions: ['some.permission'],
          config: [],
        },
      });

      await expect(loader.load()).resolves.toEqual({
        featureFlags: ['active'],
        permissions: [],
        config: {},
      });
    });
  });
});
