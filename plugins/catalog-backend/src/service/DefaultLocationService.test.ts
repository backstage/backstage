/*
 * Copyright 2021 The Backstage Authors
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

import { DefaultLocationService } from './DefaultLocationService';
import { CatalogProcessingOrchestrator } from '../processing/types';
import { LocationStore } from './types';
import { InputError } from '@backstage/errors';
import { mockCredentials } from '@backstage/backend-test-utils';

describe('DefaultLocationServiceTest', () => {
  const orchestrator: jest.Mocked<CatalogProcessingOrchestrator> = {
    process: jest.fn(),
  };
  const store: jest.Mocked<LocationStore> = {
    deleteLocation: jest.fn(),
    createLocation: jest.fn(),
    listLocations: jest.fn(),
    queryLocations: jest.fn(),
    getLocation: jest.fn(),
    updateLocation: jest.fn(),
    getLocationByEntity: jest.fn(),
  };
  const locationService = new DefaultLocationService(store, orchestrator);

  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe('createLocation', () => {
    it('should support dry run', async () => {
      store.listLocations.mockResolvedValueOnce([]);
      orchestrator.process.mockResolvedValueOnce({
        ok: true,
        state: {},
        completedEntity: {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Location',
          metadata: {
            name: 'foo',
          },
        },
        refreshKeys: [],
        deferredEntities: [
          {
            entity: {
              apiVersion: 'backstage.io/v1alpha1',
              kind: 'Component',
              metadata: {
                name: 'bar',
              },
            },
            locationKey: 'file:///tmp/mock.yaml',
          },
        ],
        relations: [],
        errors: [],
      });

      orchestrator.process.mockResolvedValueOnce({
        ok: true,
        state: {},
        completedEntity: {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Component',
          metadata: {
            name: 'bar',
          },
        },
        deferredEntities: [],
        refreshKeys: [],
        relations: [],
        errors: [],
      });

      await locationService.createLocation(
        { type: 'url', target: 'https://backstage.io/catalog-info.yaml' },
        true,
      );

      expect(orchestrator.process).toHaveBeenCalledWith({
        entity: {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Location',
          metadata: {
            annotations: {
              'backstage.io/managed-by-location':
                'url:https://backstage.io/catalog-info.yaml',
              'backstage.io/managed-by-origin-location':
                'url:https://backstage.io/catalog-info.yaml',
            },
            name: expect.stringMatching(/^generated-[0-9a-f]{40}$/),
            namespace: 'default',
          },
          spec: {
            target: 'https://backstage.io/catalog-info.yaml',
            type: 'url',
          },
        },
        state: expect.anything(),
      });

      expect(orchestrator.process).toHaveBeenCalledWith({
        entity: {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Component',
          metadata: { name: 'bar' },
        },
        state: expect.anything(),
      });
      expect(orchestrator.process).toHaveBeenCalledTimes(2);
      expect(store.createLocation).not.toHaveBeenCalled();
    });

    it('should check for location existence when running in dry run', async () => {
      const locationSpec = {
        type: 'url',
        target: 'https://backstage.io/catalog-info.yaml',
      };
      orchestrator.process.mockResolvedValueOnce({
        ok: true,
        state: {},
        completedEntity: {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Component',
          metadata: {
            name: 'bar',
          },
        },
        deferredEntities: [],
        refreshKeys: [],
        relations: [],
        errors: [],
      });

      store.listLocations.mockResolvedValueOnce([
        {
          id: '137',
          ...locationSpec,
          entityRef: 'location:default/generated-137',
        },
      ]);

      const result = await locationService.createLocation(
        { type: 'url', target: 'https://backstage.io/catalog-info.yaml' },
        true,
      );

      expect(result.exists).toBe(true);
      // An existing location previews with the ref it already has
      expect(result.location.entityRef).toBe('location:default/generated-137');
      expect(orchestrator.process).toHaveBeenCalledWith(
        expect.objectContaining({
          entity: expect.objectContaining({
            metadata: expect.objectContaining({ name: 'generated-137' }),
          }),
        }),
      );
    });

    it('should fail when there are duplicate entities using dry run', async () => {
      store.listLocations.mockResolvedValueOnce([]);
      orchestrator.process.mockResolvedValueOnce({
        ok: true,
        state: {},
        completedEntity: {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Location',
          metadata: {
            name: 'foo',
          },
        },
        refreshKeys: [],
        deferredEntities: [
          {
            entity: {
              apiVersion: 'backstage.io/v1alpha1',
              kind: 'Location',
              metadata: {
                name: 'foo',
              },
            },
            locationKey: 'file:///tmp/mock.yaml',
          },
        ],
        relations: [],
        errors: [],
      });

      orchestrator.process.mockResolvedValueOnce({
        ok: true,
        state: {},
        completedEntity: {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Location',
          metadata: {
            name: 'foo',
          },
        },
        deferredEntities: [],
        refreshKeys: [],
        relations: [],
        errors: [],
      });

      await expect(
        locationService.createLocation(
          { type: 'url', target: 'https://backstage.io/catalog-info.yaml' },
          true,
        ),
      ).rejects.toThrow('Duplicate nested entity: location:default/foo');
    });

    it('should return exists false when the location does not exist beforehand', async () => {
      orchestrator.process.mockResolvedValueOnce({
        ok: true,
        state: {},
        completedEntity: {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Component',
          metadata: {
            name: 'bar',
          },
        },
        refreshKeys: [],
        deferredEntities: [],
        relations: [],
        errors: [],
      });

      store.listLocations.mockResolvedValueOnce([
        {
          id: '987',
          type: 'url',
          target: 'https://example.com',
          entityRef: 'location:default/generated-987',
        },
      ]);

      const result = await locationService.createLocation(
        { type: 'url', target: 'https://backstage.io/catalog-info.yaml' },
        true,
      );
      expect(result.exists).toBe(false);
    });

    it('should create location', async () => {
      const locationSpec = {
        type: 'url',
        target: 'https://backstage.io/catalog-info.yaml',
      };

      store.createLocation.mockResolvedValue({
        ...locationSpec,
        id: '123',
        entityRef: 'location:default/generated-123',
      });

      await expect(
        locationService.createLocation(locationSpec, false),
      ).resolves.toEqual({
        entities: [],
        location: {
          id: '123',
          target: 'https://backstage.io/catalog-info.yaml',
          type: 'url',
          entityRef: 'location:default/generated-123',
        },
      });
      expect(store.createLocation).toHaveBeenCalledWith(
        {
          target: 'https://backstage.io/catalog-info.yaml',
          type: 'url',
        },
        expect.anything(),
      );
    });

    it('should create location with unknown type if configuration allows it', async () => {
      const locationSpec = {
        type: 'unknown',
        target: 'https://backstage.io/catalog-info.yaml',
      };

      store.createLocation.mockResolvedValue({
        ...locationSpec,
        id: '123',
        entityRef: 'location:default/generated-123',
      });

      const locationServiceAllowingUnknownType = new DefaultLocationService(
        store,
        orchestrator,
        {
          allowedLocationTypes: ['url', 'unknown'],
          defaultLocationConflictStrategy: 'reject',
        },
      );
      await expect(
        locationServiceAllowingUnknownType.createLocation(locationSpec, false),
      ).resolves.toEqual({
        entities: [],
        location: {
          id: '123',
          target: 'https://backstage.io/catalog-info.yaml',
          type: 'unknown',
          entityRef: 'location:default/generated-123',
        },
      });
      expect(store.createLocation).toHaveBeenCalledWith(
        {
          target: 'https://backstage.io/catalog-info.yaml',
          type: 'unknown',
        },
        expect.anything(),
      );
    });

    it('should not allow locations of unknown types by default', async () => {
      await expect(
        locationService.createLocation(
          {
            type: 'unknown',
            target: 'https://backstage.io/catalog-info.yaml',
          },
          false,
        ),
      ).rejects.toThrow(InputError);
    });

    it('should pass onConflict through to store', async () => {
      const locationSpec = {
        type: 'url',
        target: 'https://backstage.io/catalog-info.yaml',
      };

      store.createLocation.mockResolvedValueOnce({
        id: 'existing-id',
        ...locationSpec,
        entityRef: 'location:default/generated-existing-id',
      });

      const result = await locationService.createLocation(locationSpec, false, {
        onConflict: 'refresh',
        credentials: {} as any,
      });

      expect(result).toEqual({
        location: {
          id: 'existing-id',
          ...locationSpec,
          entityRef: 'location:default/generated-existing-id',
        },
        entities: [],
      });
      expect(store.createLocation).toHaveBeenCalledWith(locationSpec, {
        onConflict: 'refresh',
      });
    });

    it('should return default InputError for failed processed entities in dryRun mode', async () => {
      store.listLocations.mockResolvedValueOnce([]);

      orchestrator.process.mockResolvedValueOnce({
        ok: false,
        errors: [new Error('Error: Unable to read url')],
      });

      await expect(
        locationService.createLocation(
          {
            type: 'url',
            target: 'https://backstage.io/wrong-url/catalog-info.yaml',
          },
          true,
        ),
      ).rejects.toThrow(InputError);
    });
  });

  describe('listLocations', () => {
    it('should call locationStore.deleteLocation', async () => {
      await locationService.listLocations();
      expect(store.listLocations).toHaveBeenCalled();
    });
  });

  describe('queryLocations', () => {
    it('should call locationStore.queryLocations', async () => {
      await locationService.queryLocations({
        limit: 10,
        afterId: '123',
        query: { type: 'url' },
        credentials: null as any,
      });
      expect(store.queryLocations).toHaveBeenCalledWith({
        limit: 10,
        afterId: '123',
        query: { type: 'url' },
      });
    });
  });

  describe('deleteLocation', () => {
    it('should call locationStore.deleteLocation', async () => {
      await locationService.deleteLocation('123');
      expect(store.deleteLocation).toHaveBeenCalledWith('123');
    });
  });

  describe('getLocation', () => {
    it('should call locationStore.getLocation', async () => {
      await locationService.getLocation('123');
      expect(store.getLocation).toHaveBeenCalledWith('123');
    });
  });

  describe('updateLocation', () => {
    it('should not allow locations of disallowed types', async () => {
      await expect(
        locationService.updateLocation(
          'some-id',
          { type: 'unknown', target: 'https://backstage.io/catalog-info.yaml' },
          { credentials: mockCredentials.none() },
        ),
      ).rejects.toThrow(InputError);
    });

    it('should delegate to store for allowed types', async () => {
      const updated = {
        id: 'some-id',
        type: 'url',
        target: 'https://backstage.io/catalog-info.yaml',
        entityRef: 'location:default/generated-abc',
      };
      store.updateLocation.mockResolvedValue(updated);

      await expect(
        locationService.updateLocation(
          'some-id',
          { type: 'url', target: 'https://backstage.io/catalog-info.yaml' },
          { credentials: mockCredentials.none() },
        ),
      ).resolves.toEqual(updated);

      expect(store.updateLocation).toHaveBeenCalledWith('some-id', {
        type: 'url',
        target: 'https://backstage.io/catalog-info.yaml',
      });
    });
  });

  describe('getLocationByEntity', () => {
    it('should call locationStore.getLocationByEntity', async () => {
      await locationService.getLocationByEntity({
        kind: 'c',
        namespace: 'ns',
        name: 'n',
      });
      expect(store.getLocationByEntity).toHaveBeenCalledWith({
        kind: 'c',
        namespace: 'ns',
        name: 'n',
      });
    });
  });
});
