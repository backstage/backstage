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

import { Hash } from 'node:crypto';
import { DateTime } from 'luxon';
import waitForExpect from 'wait-for-expect';
import { DefaultProcessingDatabase } from '../database/DefaultProcessingDatabase';
import { DefaultCatalogProcessingEngine } from './DefaultCatalogProcessingEngine';
import { markForStitching } from '../database/operations/stitcher/markForStitching';
import { CatalogProcessingOrchestrator } from './types';
import { ConfigReader } from '@backstage/config';
import { mockServices } from '@backstage/backend-test-utils';
import { metricsServiceMock } from '@backstage/backend-test-utils/alpha';

jest.mock('../database/operations/stitcher/markForStitching');
const mockMarkForStitching = jest.mocked(markForStitching);

describe('DefaultCatalogProcessingEngine', () => {
  const db = {
    transaction: jest.fn(),
    getProcessableEntities: jest.fn(),
    updateProcessedEntity: jest.fn(),
    updateProcessedEntityErrors: jest.fn(),
    updateEntityCache: jest.fn(),
    listParents: jest.fn(),
    setRefreshKeys: jest.fn(),
  } as unknown as jest.Mocked<DefaultProcessingDatabase>;
  const orchestrator: jest.Mocked<CatalogProcessingOrchestrator> = {
    process: jest.fn(),
  };
  const hash = {
    update: () => hash,
    digest: jest.fn(),
  } as unknown as jest.Mocked<Hash>;

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('should process stuff', async () => {
    orchestrator.process.mockResolvedValue({
      ok: true,
      completedEntity: {
        apiVersion: '1',
        kind: 'Location',
        metadata: { name: 'test' },
      },
      relations: [],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      createHash: () => hash,
      scheduler: mockServices.scheduler(),
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    const tx = (() => {}) as any;
    db.transaction.mockImplementation(cb => cb(tx));

    db.getProcessableEntities
      .mockImplementation(async () => {
        await engine.stop();
        return { items: [] };
      })
      .mockResolvedValueOnce({
        items: [
          {
            entityRef: 'foo',
            id: '1',
            unprocessedEntity: {
              apiVersion: '1',
              kind: 'Location',
              metadata: { name: 'test' },
            },
            resultHash: '',
            state: [] as any,
            nextUpdateAt: DateTime.now(),
          },
        ],
      });
    db.listParents.mockResolvedValue({ entityRefs: [] });
    db.updateProcessedEntity.mockResolvedValue({
      relationsChange: { deleted: [], inserted: [] },
    });

    await engine.start();
    await waitForExpect(() => {
      expect(orchestrator.process).toHaveBeenCalledTimes(1);
      expect(orchestrator.process).toHaveBeenCalledWith({
        entity: {
          apiVersion: '1',
          kind: 'Location',
          metadata: { name: 'test' },
        },
        state: [], // State is forwarded as is, even if it's a bad format
        signal: expect.any(AbortSignal),
      });
      expect(orchestrator.process.mock.calls[0][0].signal?.aborted).toBe(false);
      expect(db.updateProcessedEntity).toHaveBeenCalledWith(
        tx,
        expect.anything(),
      );
      expect(mockMarkForStitching).toHaveBeenCalledWith({
        knex: tx,
        entityRefs: new Set(['location:default/test']),
      });
    });
    await engine.stop();
  });

  it('should process stuff even if the first attempt fail', async () => {
    orchestrator.process.mockResolvedValue({
      ok: true,
      completedEntity: {
        apiVersion: '1',
        kind: 'Location',
        metadata: { name: 'test' },
      },
      relations: [],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    db.getProcessableEntities
      .mockImplementation(async () => {
        await engine.stop();
        return { items: [] };
      })
      .mockRejectedValueOnce(new Error('I FAILED'))
      .mockResolvedValueOnce({
        items: [
          {
            entityRef: 'foo',
            id: '1',
            unprocessedEntity: {
              apiVersion: '1',
              kind: 'Location',
              metadata: { name: 'test' },
            },
            resultHash: '',
            state: { cache: { myProcessor: { myKey: 'myValue' } } },
            nextUpdateAt: DateTime.now(),
          },
        ],
      });
    db.listParents.mockResolvedValue({ entityRefs: [] });
    db.updateProcessedEntity.mockImplementation(async () => ({
      relationsChange: { deleted: [], inserted: [] },
    }));

    await engine.start();
    await waitForExpect(() => {
      expect(orchestrator.process).toHaveBeenCalledTimes(1);
      expect(orchestrator.process).toHaveBeenCalledWith({
        entity: {
          apiVersion: '1',
          kind: 'Location',
          metadata: { name: 'test' },
        },
        state: { cache: { myProcessor: { myKey: 'myValue' } } },
        signal: expect.any(AbortSignal),
      });
    });
    await engine.stop();
  });

  it('stores processing errors and schedules stitching in one transaction', async () => {
    const entity = {
      apiVersion: '1',
      kind: 'Location',
      metadata: { name: 'test' },
    };
    orchestrator.process.mockResolvedValue({ ok: false, errors: [] });
    hash.digest.mockReturnValue('new-result-hash');

    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: { client: { config: { client: 'pg' } } } as any,
      orchestrator,
      createHash: () => hash,
      scheduler: mockServices.scheduler(),
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });
    db.transaction.mockImplementation(cb => cb((() => {}) as any));
    mockMarkForStitching
      .mockRejectedValueOnce(
        Object.assign(new Error('deadlock detected'), { code: '40P01' }),
      )
      .mockResolvedValue(undefined);
    db.getProcessableEntities
      .mockImplementation(async () => {
        await engine.stop();
        return { items: [] };
      })
      .mockResolvedValueOnce({
        items: [
          {
            entityRef: 'location:default/test',
            id: '1',
            unprocessedEntity: entity,
            resultHash: 'old-result-hash',
            state: {},
            nextUpdateAt: DateTime.now(),
          },
        ],
      });

    await engine.start();
    await waitForExpect(() => {
      const tx1 = db.updateProcessedEntityErrors.mock.calls[0]?.[0];
      const tx2 = db.updateProcessedEntityErrors.mock.calls[1]?.[0];
      expect(db.updateProcessedEntityErrors).toHaveBeenNthCalledWith(
        1,
        tx1,
        expect.objectContaining({ id: '1', resultHash: 'new-result-hash' }),
      );
      expect(mockMarkForStitching).toHaveBeenNthCalledWith(1, {
        knex: tx1,
        entityRefs: ['location:default/test'],
      });
      expect(db.updateProcessedEntityErrors).toHaveBeenNthCalledWith(
        2,
        tx2,
        expect.objectContaining({ id: '1', resultHash: 'new-result-hash' }),
      );
      expect(mockMarkForStitching).toHaveBeenNthCalledWith(2, {
        knex: tx2,
        entityRefs: ['location:default/test'],
      });
      expect(tx1).not.toBe(tx2);
    });
    await engine.stop();
  });

  it('recomputes changed relation sources when retrying a successful processing transaction', async () => {
    const entity = {
      apiVersion: '1',
      kind: 'Location',
      metadata: { name: 'test' },
    };
    orchestrator.process.mockResolvedValue({
      ok: true,
      completedEntity: entity,
      relations: [],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });
    hash.digest.mockReturnValue('new-result-hash');
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: { client: { config: { client: 'pg' } } } as any,
      orchestrator,
      createHash: () => hash,
      scheduler: mockServices.scheduler(),
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });
    db.transaction.mockImplementation(cb => cb((() => {}) as any));
    db.listParents.mockResolvedValue({ entityRefs: [] });
    const relation = (source: string) => ({
      source_entity_ref: source,
      target_entity_ref: 'location:default/test',
      type: 'hasPart',
    });
    db.updateProcessedEntity
      .mockResolvedValueOnce({
        relationsChange: {
          deleted: [relation('component:default/rolled-back')],
          inserted: [],
        },
      })
      .mockResolvedValueOnce({
        relationsChange: {
          deleted: [relation('component:default/removed')],
          inserted: [relation('component:default/added')],
        },
      });
    mockMarkForStitching
      .mockRejectedValueOnce(
        Object.assign(new Error('deadlock detected'), { code: '40P01' }),
      )
      .mockResolvedValue(undefined);
    db.getProcessableEntities
      .mockImplementation(async () => {
        await engine.stop();
        return { items: [] };
      })
      .mockResolvedValueOnce({
        items: [
          {
            entityRef: 'location:default/test',
            id: '1',
            unprocessedEntity: entity,
            resultHash: 'old-result-hash',
            state: {},
            nextUpdateAt: DateTime.now(),
          },
        ],
      });

    try {
      await engine.start();
      await waitForExpect(() => {
        expect(mockMarkForStitching).toHaveBeenCalledTimes(2);
        expect(db.updateProcessedEntity).toHaveBeenCalledTimes(2);
        const tx1 = db.updateProcessedEntity.mock.calls[0][0];
        const tx2 = db.updateProcessedEntity.mock.calls[1][0];
        expect(tx1).not.toBe(tx2);
        expect(mockMarkForStitching).toHaveBeenNthCalledWith(1, {
          knex: tx1,
          entityRefs: new Set([
            'location:default/test',
            'component:default/rolled-back',
          ]),
        });
        expect(mockMarkForStitching).toHaveBeenNthCalledWith(2, {
          knex: tx2,
          entityRefs: new Set([
            'location:default/test',
            'component:default/removed',
            'component:default/added',
          ]),
        });
        expect(orchestrator.process).toHaveBeenCalledTimes(1);
      });
    } finally {
      await engine.stop();
    }
  });

  it('runs fully when hash mismatches, early-outs when hash matches', async () => {
    const entity = {
      apiVersion: '1',
      kind: 'Location',
      metadata: { name: 'test' },
    };

    const refreshState = {
      id: '',
      entityRef: '',
      unprocessedEntity: entity,
      resultHash: 'the matching hash',
      state: {},
      nextUpdateAt: DateTime.now(),
      lastDiscoveryAt: DateTime.now(),
    };

    hash.digest.mockReturnValue('the matching hash');

    orchestrator.process.mockResolvedValue({
      ok: true,
      completedEntity: entity,
      relations: [],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });

    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    db.listParents.mockResolvedValue({ entityRefs: [] });
    db.getProcessableEntities
      .mockResolvedValueOnce({
        items: [{ ...refreshState, resultHash: 'NOT RIGHT' }],
      })
      .mockResolvedValue({ items: [] });
    db.updateProcessedEntity.mockImplementation(async () => ({
      relationsChange: { deleted: [], inserted: [] },
    }));

    await engine.start();

    await waitForExpect(() => {
      expect(orchestrator.process).toHaveBeenCalledTimes(1);
      expect(hash.digest).toHaveBeenCalledTimes(1);
      expect(db.updateProcessedEntity).toHaveBeenCalledTimes(1);
      expect(db.listParents).toHaveBeenCalledTimes(1);
      expect(mockMarkForStitching).toHaveBeenCalledTimes(1);
    });
    expect(db.updateEntityCache).not.toHaveBeenCalled();

    db.getProcessableEntities
      .mockReset()
      .mockResolvedValueOnce({
        items: [{ ...refreshState, state: { something: 'different' } }],
      })
      .mockResolvedValue({ items: [] });

    await waitForExpect(() => {
      expect(orchestrator.process).toHaveBeenCalledTimes(2);
      expect(hash.digest).toHaveBeenCalledTimes(2);
      expect(db.updateProcessedEntity).toHaveBeenCalledTimes(1);
      expect(db.updateEntityCache).toHaveBeenCalledTimes(1);
      expect(db.listParents).toHaveBeenCalledTimes(2);
      expect(mockMarkForStitching).toHaveBeenCalledTimes(1);
    });
    expect(db.updateEntityCache).toHaveBeenCalledWith(expect.anything(), {
      id: '',
      state: { ttl: 5 },
    });
    await engine.stop();
  });

  it('should decrease the state ttl if there are errors', async () => {
    const entity = {
      apiVersion: '1',
      kind: 'Location',
      metadata: { name: 'test' },
    };

    const refreshState = {
      id: '',
      entityRef: '',
      unprocessedEntity: entity,
      resultHash: 'the matching hash',
      state: { some: 'value', ttl: 1 },
      nextUpdateAt: DateTime.now(),
      lastDiscoveryAt: DateTime.now(),
    };

    hash.digest.mockReturnValue('the matching hash');

    orchestrator.process.mockResolvedValue({
      ok: false,
      errors: [],
    });

    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    await engine.start();

    db.getProcessableEntities
      .mockResolvedValueOnce({
        items: [refreshState],
      })
      .mockResolvedValue({ items: [] });
    db.listParents.mockResolvedValue({ entityRefs: [] });
    db.updateProcessedEntity.mockImplementation(async () => ({
      relationsChange: { deleted: [], inserted: [] },
    }));

    await waitForExpect(() => {
      expect(db.updateEntityCache).toHaveBeenCalledTimes(1);
    });

    expect(db.updateEntityCache).toHaveBeenCalledWith(expect.anything(), {
      id: '',
      state: { some: 'value', ttl: 0 },
    });

    // Second run, the TTL should now reach 0 and the cache should be cleared
    db.getProcessableEntities
      .mockResolvedValueOnce({
        items: [
          {
            ...refreshState,
            state: db.updateEntityCache.mock.calls[0][1].state,
          },
        ],
      })
      .mockResolvedValue({ items: [] });

    db.updateEntityCache.mockReset();
    await waitForExpect(() => {
      expect(db.updateEntityCache).toHaveBeenCalledTimes(1);
    });

    expect(db.updateEntityCache).toHaveBeenCalledWith(expect.anything(), {
      id: '',
      state: {},
    });

    await engine.stop();
  });

  it('should stitch both the previous and new sources when relations change', async () => {
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      pollingIntervalMs: 100,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    const entity = {
      apiVersion: '1',
      kind: 'k',
      metadata: { name: 'me', namespace: 'ns' },
    };
    const processableEntity = {
      entityRef: 'foo',
      id: '1',
      unprocessedEntity: entity,
      resultHash: '',
      state: [] as any,
      nextUpdateAt: DateTime.now(),
      lastDiscoveryAt: DateTime.now(),
    };

    db.listParents.mockResolvedValue({ entityRefs: [] });
    db.getProcessableEntities
      .mockResolvedValueOnce({
        items: [processableEntity],
      })
      .mockResolvedValueOnce({
        items: [processableEntity],
      });
    db.updateProcessedEntity
      .mockImplementationOnce(async () => ({
        relationsChange: {
          deleted: [],
          inserted: [
            {
              source_entity_ref: 'k:ns/other1',
              type: 't',
              target_entity_ref: 'k:ns/me',
            },
            {
              source_entity_ref: 'k:ns/other2',
              type: 't',
              target_entity_ref: 'k:ns/me',
            },
          ],
        },
      }))
      .mockImplementationOnce(async () => ({
        relationsChange: {
          deleted: [
            {
              source_entity_ref: 'k:ns/other1',
              type: 't',
              target_entity_ref: 'k:ns/me',
            },
          ],
          inserted: [
            {
              source_entity_ref: 'k:ns/other3',
              type: 't',
              target_entity_ref: 'k:ns/me',
            },
          ],
        },
      }));

    orchestrator.process
      .mockResolvedValueOnce({
        ok: true,
        completedEntity: entity,
        relations: [
          {
            type: 't',
            source: { kind: 'k', namespace: 'ns', name: 'other1' },
            target: { kind: 'k', namespace: 'ns', name: 'me' },
          },
          {
            type: 't',
            source: { kind: 'k', namespace: 'ns', name: 'other2' },
            target: { kind: 'k', namespace: 'ns', name: 'me' },
          },
        ],
        errors: [],
        deferredEntities: [],
        state: {},
        refreshKeys: [],
      })
      .mockResolvedValueOnce({
        ok: true,
        completedEntity: entity,
        relations: [
          {
            type: 't',
            source: { kind: 'k', namespace: 'ns', name: 'other2' },
            target: { kind: 'k', namespace: 'ns', name: 'me' },
          },
          {
            type: 't',
            source: { kind: 'k', namespace: 'ns', name: 'other3' },
            target: { kind: 'k', namespace: 'ns', name: 'me' },
          },
        ],
        errors: [],
        deferredEntities: [],
        state: {},
        refreshKeys: [],
      });

    await engine.start();
    await waitForExpect(() => {
      expect(mockMarkForStitching).toHaveBeenCalledTimes(2);
    });
    expect([...mockMarkForStitching.mock.calls[0][0].entityRefs!]).toEqual(
      expect.arrayContaining(['k:ns/me', 'k:ns/other1', 'k:ns/other2']),
    );
    expect([...mockMarkForStitching.mock.calls[1][0].entityRefs!]).toEqual(
      expect.arrayContaining(['k:ns/me', 'k:ns/other1', 'k:ns/other3']),
    );
    await engine.stop();
  });

  it('should stitch both the previous and new sources when relation target changes', async () => {
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      pollingIntervalMs: 100,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    const entity = {
      apiVersion: '1',
      kind: 'k',
      metadata: { name: 'me', namespace: 'ns' },
    };
    const processableEntity = {
      entityRef: 'foo',
      id: '1',
      unprocessedEntity: entity,
      resultHash: '',
      state: [] as any,
      nextUpdateAt: DateTime.now(),
      lastDiscoveryAt: DateTime.now(),
    };

    db.listParents.mockResolvedValue({ entityRefs: [] });
    db.getProcessableEntities
      .mockResolvedValueOnce({
        items: [processableEntity],
      })
      .mockResolvedValueOnce({
        items: [processableEntity],
      });
    db.updateProcessedEntity
      .mockImplementationOnce(async () => ({
        relationsChange: {
          deleted: [],
          inserted: [
            {
              source_entity_ref: 'k:ns/other1',
              type: 't',
              target_entity_ref: 'k:ns/me',
            },
          ],
        },
      }))
      .mockImplementationOnce(async () => ({
        relationsChange: {
          deleted: [
            {
              source_entity_ref: 'k:ns/other1',
              type: 't',
              target_entity_ref: 'k:ns/me',
            },
          ],
          inserted: [
            {
              source_entity_ref: 'k:ns/other1',
              type: 't',
              target_entity_ref: 'k:ns/newtarget',
            },
          ],
        },
      }));

    orchestrator.process
      .mockResolvedValueOnce({
        ok: true,
        completedEntity: entity,
        relations: [
          {
            type: 't',
            source: { kind: 'k', namespace: 'ns', name: 'other1' },
            target: { kind: 'k', namespace: 'ns', name: 'me' },
          },
        ],
        errors: [],
        deferredEntities: [],
        state: {},
        refreshKeys: [],
      })
      .mockResolvedValueOnce({
        ok: true,
        completedEntity: entity,
        // change just the target of the relationship to a new entity,
        // leaving the source and relation type the same.
        // see: https://github.com/backstage/backstage/issues/27325
        relations: [
          {
            type: 't',
            source: { kind: 'k', namespace: 'ns', name: 'other1' },
            target: { kind: 'k', namespace: 'ns', name: 'newtarget' },
          },
        ],
        errors: [],
        deferredEntities: [],
        state: {},
        refreshKeys: [],
      });

    await engine.start();
    await waitForExpect(() => {
      expect(mockMarkForStitching).toHaveBeenCalledTimes(2);
    });
    expect([...mockMarkForStitching.mock.calls[0][0].entityRefs!]).toEqual(
      expect.arrayContaining(['k:ns/me', 'k:ns/other1']),
    );
    // As a result of switching the relationship for source other1 to
    // a new target entity, the other1 relationship source must be
    // restitched.
    expect([...mockMarkForStitching.mock.calls[1][0].entityRefs!]).toEqual(
      expect.arrayContaining(['k:ns/me', 'k:ns/other1']),
    );
    await engine.stop();
  });

  it('should not stitch sources entities when relations are the same', async () => {
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      pollingIntervalMs: 100,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    const entity = {
      apiVersion: '1',
      kind: 'k',
      metadata: { name: 'me', namespace: 'ns' },
    };
    const processableEntity = {
      entityRef: 'foo',
      id: '1',
      unprocessedEntity: entity,
      resultHash: '',
      state: [] as any,
      nextUpdateAt: DateTime.now(),
      lastDiscoveryAt: DateTime.now(),
    };

    db.listParents.mockResolvedValue({ entityRefs: [] });
    db.getProcessableEntities.mockResolvedValueOnce({
      items: [processableEntity],
    });
    db.updateProcessedEntity.mockImplementationOnce(async () => ({
      relationsChange: { deleted: [], inserted: [] },
    }));

    orchestrator.process.mockResolvedValueOnce({
      ok: true,
      completedEntity: entity,
      relations: [
        {
          type: 't',
          source: { kind: 'k', namespace: 'ns', name: 'other1' },
          target: { kind: 'k', namespace: 'ns', name: 'me' },
        },
        {
          type: 't',
          source: { kind: 'k', namespace: 'ns', name: 'other2' },
          target: { kind: 'k', namespace: 'ns', name: 'me' },
        },
      ],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });

    await engine.start();
    await waitForExpect(() => {
      expect(mockMarkForStitching).toHaveBeenCalledTimes(1);
    });
    expect([...mockMarkForStitching.mock.calls[0][0].entityRefs!]).toEqual([
      'k:ns/me',
    ]);
    await engine.stop();
  });

  it('should stitch sources entities when new relation of different type added', async () => {
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      pollingIntervalMs: 100,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    const entity = {
      apiVersion: '1',
      kind: 'k',
      metadata: { name: 'me', namespace: 'ns' },
    };
    const processableEntity = {
      entityRef: 'foo',
      id: '1',
      unprocessedEntity: entity,
      resultHash: '',
      state: [] as any,
      nextUpdateAt: DateTime.now(),
      lastDiscoveryAt: DateTime.now(),
    };

    db.listParents.mockResolvedValue({ entityRefs: [] });
    db.getProcessableEntities.mockResolvedValueOnce({
      items: [processableEntity],
    });
    db.updateProcessedEntity.mockImplementationOnce(async () => ({
      relationsChange: {
        deleted: [],
        inserted: [
          {
            source_entity_ref: 'k:ns/other2',
            type: 'u',
            target_entity_ref: 'k:ns/me',
          },
        ],
      },
    }));

    orchestrator.process.mockResolvedValueOnce({
      ok: true,
      completedEntity: entity,
      relations: [
        {
          type: 't',
          source: { kind: 'k', namespace: 'ns', name: 'other1' },
          target: { kind: 'k', namespace: 'ns', name: 'me' },
        },
        {
          type: 't',
          source: { kind: 'k', namespace: 'ns', name: 'other2' },
          target: { kind: 'k', namespace: 'ns', name: 'me' },
        },
        {
          type: 'u',
          source: { kind: 'k', namespace: 'ns', name: 'other2' },
          target: { kind: 'k', namespace: 'ns', name: 'me' },
        },
      ],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });

    await engine.start();
    await waitForExpect(() => {
      expect(mockMarkForStitching).toHaveBeenCalledTimes(1);
    });
    expect([...mockMarkForStitching.mock.calls[0][0].entityRefs!]).toEqual(
      expect.arrayContaining(['k:ns/me', 'k:ns/other2']),
    );
    await engine.stop();
  });

  it('should stitch sources entities when relation is removed', async () => {
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: {} as any,
      orchestrator: orchestrator,
      scheduler: mockServices.scheduler(),
      createHash: () => hash,
      pollingIntervalMs: 100,
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));

    const entity = {
      apiVersion: '1',
      kind: 'k',
      metadata: { name: 'me', namespace: 'ns' },
    };
    const processableEntity = {
      entityRef: 'foo',
      id: '1',
      unprocessedEntity: entity,
      resultHash: '',
      state: [] as any,
      nextUpdateAt: DateTime.now(),
      lastDiscoveryAt: DateTime.now(),
    };

    db.listParents.mockResolvedValue({ entityRefs: [] });
    db.getProcessableEntities.mockResolvedValueOnce({
      items: [processableEntity],
    });
    db.updateProcessedEntity.mockImplementationOnce(async () => ({
      relationsChange: {
        deleted: [
          {
            source_entity_ref: 'k:ns/other2',
            type: 't',
            target_entity_ref: 'k:ns/me',
          },
        ],
        inserted: [],
      },
    }));

    orchestrator.process.mockResolvedValueOnce({
      ok: true,
      completedEntity: entity,
      relations: [
        {
          type: 't',
          source: { kind: 'k', namespace: 'ns', name: 'other1' },
          target: { kind: 'k', namespace: 'ns', name: 'me' },
        },
      ],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });

    await engine.start();
    await waitForExpect(() => {
      expect(mockMarkForStitching).toHaveBeenCalledTimes(1);
    });
    expect([...mockMarkForStitching.mock.calls[0][0].entityRefs!]).toEqual(
      expect.arrayContaining(['k:ns/me', 'k:ns/other2']),
    );
    await engine.stop();
  });

  it('fails clearly when the configured processing timeout is invalid', () => {
    expect(
      () =>
        new DefaultCatalogProcessingEngine({
          config: new ConfigReader({
            catalog: { processingTimeout: 'not a duration' },
          }),
          logger: mockServices.logger.mock(),
          processingDatabase: db,
          knex: {} as any,
          orchestrator,
          createHash: () => hash,
          scheduler: mockServices.scheduler(),
          events: mockServices.events.mock(),
          metrics: metricsServiceMock.mock(),
        }),
    ).toThrow(/Invalid duration/);
  });

  it.each([
    ['a zero duration object', { milliseconds: 0 }],
    ['a zero duration string', '0ms'],
    ['a negative duration', { milliseconds: -5 }],
    ['a NaN duration', { milliseconds: NaN }],
    ['an infinite duration', { milliseconds: Infinity }],
    ['a negative infinite duration', { milliseconds: -Infinity }],
    ['a duration beyond the maximum timer delay', { days: 30 }],
  ])('rejects %s as a processing timeout', (_name, processingTimeout) => {
    expect(
      () =>
        new DefaultCatalogProcessingEngine({
          config: new ConfigReader({ catalog: { processingTimeout } }),
          logger: mockServices.logger.mock(),
          processingDatabase: db,
          knex: {} as any,
          orchestrator,
          createHash: () => hash,
          scheduler: mockServices.scheduler(),
          events: mockServices.events.mock(),
          metrics: metricsServiceMock.mock(),
        }),
    ).toThrow(/Invalid catalog.processingTimeout/);
  });

  it('does not time out while database writes are still running', async () => {
    orchestrator.process.mockResolvedValue({
      ok: true,
      completedEntity: {
        apiVersion: '1',
        kind: 'Location',
        metadata: { name: 'test' },
      },
      relations: [],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });

    const logger = mockServices.logger.mock();
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({
        catalog: { processingTimeout: { milliseconds: 20 } },
      }),
      logger,
      processingDatabase: db,
      knex: {} as any,
      orchestrator,
      createHash: () => hash,
      scheduler: mockServices.scheduler(),
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    let releaseWrite!: () => void;
    const writeBlocked = new Promise<void>(resolve => {
      releaseWrite = resolve;
    });
    const tx = (() => {}) as any;
    db.transaction.mockImplementation(cb => cb(tx));
    db.getProcessableEntities
      .mockImplementation(async () => {
        await engine.stop();
        return { items: [] };
      })
      .mockResolvedValueOnce({
        items: [
          {
            entityRef: 'location:default/test',
            id: '1',
            unprocessedEntity: {
              apiVersion: '1',
              kind: 'Location',
              metadata: { name: 'test' },
            },
            resultHash: '',
            state: {},
            nextUpdateAt: DateTime.now(),
          },
        ],
      });
    db.listParents.mockResolvedValue({ entityRefs: [] });
    db.updateProcessedEntity.mockImplementation(async () => {
      await writeBlocked;
      return { relationsChange: { deleted: [], inserted: [] } };
    });
    hash.digest.mockReturnValue('the new hash');

    await engine.start();
    await waitForExpect(() =>
      expect(db.updateProcessedEntity).toHaveBeenCalledTimes(1),
    );
    await new Promise(resolve => setTimeout(resolve, 60));
    expect(logger.warn).not.toHaveBeenCalledWith(
      expect.stringContaining('timed out'),
    );

    releaseWrite();
    await engine.stop();
  });

  it('aborts on timeout while keeping the slot until the work actually settles', async () => {
    const entity = {
      apiVersion: '1',
      kind: 'Location',
      metadata: { name: 'test' },
    };
    let receivedSignal: AbortSignal | undefined;
    let settle!: (result: any) => void;
    orchestrator.process.mockImplementation(({ signal }) => {
      receivedSignal = signal;
      return new Promise(resolve => {
        settle = resolve;
      });
    });

    const logger = mockServices.logger.mock();
    const metrics = metricsServiceMock.mock();
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({
        catalog: { processingTimeout: { milliseconds: 20 } },
      }),
      logger,
      processingDatabase: db,
      knex: {} as any,
      orchestrator,
      createHash: () => hash,
      scheduler: mockServices.scheduler(),
      events: mockServices.events.mock(),
      metrics,
    });

    const tx = (() => {}) as any;
    db.transaction.mockImplementation(cb => cb(tx));
    db.getProcessableEntities
      .mockImplementation(async () => {
        await engine.stop();
        return { items: [] };
      })
      .mockResolvedValueOnce({
        items: [
          {
            entityRef: 'location:default/test',
            id: '1',
            unprocessedEntity: entity,
            resultHash: '',
            state: {},
            nextUpdateAt: DateTime.now(),
          },
        ],
      });
    db.listParents.mockResolvedValue({ entityRefs: [] });
    db.updateProcessedEntity.mockResolvedValue({
      relationsChange: { deleted: [], inserted: [] },
    });
    hash.digest.mockReturnValue('the new hash');

    await engine.start();

    await waitForExpect(() => expect(receivedSignal?.aborted).toBe(true));
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('timed out'),
    );
    expect(receivedSignal?.reason).toBeInstanceOf(Error);
    expect((receivedSignal?.reason as Error).message).toBe(
      'Processing timed out after 20ms',
    );

    const createCounter = metrics.createCounter as jest.Mock;
    const counterIndex = createCounter.mock.calls.findIndex(
      ([name]) => name === 'catalog.processing.timeouts.count',
    );
    expect(counterIndex).toBeGreaterThan(-1);
    expect(
      createCounter.mock.results[counterIndex].value.add,
    ).toHaveBeenCalledWith(1);

    // The promise is still pending: no slot release and no writes yet.
    expect(db.updateProcessedEntity).not.toHaveBeenCalled();
    expect(orchestrator.process).toHaveBeenCalledTimes(1);

    settle({
      ok: true,
      completedEntity: entity,
      relations: [],
      errors: [],
      deferredEntities: [],
      state: {},
      refreshKeys: [],
    });

    // Although the aborted run settled with ok: true, its output must not be
    // persisted as a success; the timeout is recorded through the errors
    // path instead.
    await waitForExpect(() =>
      expect(db.updateProcessedEntityErrors).toHaveBeenCalledTimes(1),
    );
    expect(db.updateProcessedEntity).not.toHaveBeenCalled();
    expect(db.updateProcessedEntityErrors).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        errors: expect.stringContaining('Processing timed out after 20ms'),
      }),
    );
    expect(orchestrator.process).toHaveBeenCalledTimes(1);
    await engine.stop();
  });

  it('handles a late rejection after cancellation without an unhandled rejection', async () => {
    const entity = {
      apiVersion: '1',
      kind: 'Location',
      metadata: { name: 'test' },
    };
    let receivedSignal: AbortSignal | undefined;
    let rejectProcess!: (error: Error) => void;
    orchestrator.process.mockImplementation(({ signal }) => {
      receivedSignal = signal;
      return new Promise((_, reject) => {
        rejectProcess = reject;
      });
    });

    const logger = mockServices.logger.mock();
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({
        catalog: { processingTimeout: { milliseconds: 20 } },
      }),
      logger,
      processingDatabase: db,
      knex: {} as any,
      orchestrator,
      createHash: () => hash,
      scheduler: mockServices.scheduler(),
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));
    db.getProcessableEntities
      .mockImplementation(async () => {
        await engine.stop();
        return { items: [] };
      })
      .mockResolvedValueOnce({
        items: [
          {
            entityRef: 'location:default/test',
            id: '1',
            unprocessedEntity: entity,
            resultHash: '',
            state: {},
            nextUpdateAt: DateTime.now(),
          },
        ],
      });

    const unhandledRejection = jest.fn();
    process.on('unhandledRejection', unhandledRejection);
    try {
      await engine.start();
      await waitForExpect(() => expect(receivedSignal?.aborted).toBe(true));
      rejectProcess(new Error('late processor failure'));
      await waitForExpect(() =>
        expect(logger.warn).toHaveBeenCalledWith(
          expect.stringContaining('failed'),
          expect.any(Error),
        ),
      );
      expect(db.updateProcessedEntity).not.toHaveBeenCalled();
      expect(unhandledRejection).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandledRejection);
      await engine.stop();
    }
  });

  it('keeps handling rejections when no timeout is configured', async () => {
    const entity = {
      apiVersion: '1',
      kind: 'Location',
      metadata: { name: 'test' },
    };
    let receivedSignal: AbortSignal | undefined;
    orchestrator.process.mockImplementation(({ signal }) => {
      receivedSignal = signal;
      return Promise.reject(new Error('processor failed'));
    });

    const logger = mockServices.logger.mock();
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({}),
      logger,
      processingDatabase: db,
      knex: {} as any,
      orchestrator,
      createHash: () => hash,
      scheduler: mockServices.scheduler(),
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));
    db.getProcessableEntities
      .mockImplementation(async () => {
        await engine.stop();
        return { items: [] };
      })
      .mockResolvedValueOnce({
        items: [
          {
            entityRef: 'location:default/test',
            id: '1',
            unprocessedEntity: entity,
            resultHash: '',
            state: {},
            nextUpdateAt: DateTime.now(),
          },
        ],
      });

    await engine.start();
    await waitForExpect(() =>
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('failed'),
        expect.any(Error),
      ),
    );
    expect(receivedSignal?.aborted).toBe(false);
    expect(logger.warn).not.toHaveBeenCalledWith(
      expect.stringContaining('timed out'),
    );
    await engine.stop();
  });

  it('clears the timeout timer once the work settles', async () => {
    const setTimeoutSpy = jest.spyOn(global, 'setTimeout');
    const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');
    const timeoutMs = 12345;

    try {
      orchestrator.process.mockResolvedValue({
        ok: true,
        completedEntity: {
          apiVersion: '1',
          kind: 'Location',
          metadata: { name: 'test' },
        },
        relations: [],
        errors: [],
        deferredEntities: [],
        state: {},
        refreshKeys: [],
      });

      const engine = new DefaultCatalogProcessingEngine({
        config: new ConfigReader({
          catalog: { processingTimeout: { milliseconds: timeoutMs } },
        }),
        logger: mockServices.logger.mock(),
        processingDatabase: db,
        knex: {} as any,
        orchestrator,
        createHash: () => hash,
        scheduler: mockServices.scheduler(),
        events: mockServices.events.mock(),
        metrics: metricsServiceMock.mock(),
      });

      db.transaction.mockImplementation(cb => cb((() => {}) as any));
      db.getProcessableEntities
        .mockImplementation(async () => {
          await engine.stop();
          return { items: [] };
        })
        .mockResolvedValueOnce({
          items: [
            {
              entityRef: 'location:default/test',
              id: '1',
              unprocessedEntity: {
                apiVersion: '1',
                kind: 'Location',
                metadata: { name: 'test' },
              },
              resultHash: '',
              state: {},
              nextUpdateAt: DateTime.now(),
            },
          ],
        });
      db.listParents.mockResolvedValue({ entityRefs: [] });
      db.updateProcessedEntity.mockResolvedValue({
        relationsChange: { deleted: [], inserted: [] },
      });
      hash.digest.mockReturnValue('the new hash');

      await engine.start();
      await waitForExpect(() =>
        expect(db.updateProcessedEntity).toHaveBeenCalledTimes(1),
      );

      const timeoutCall = setTimeoutSpy.mock.calls.findIndex(
        ([, delay]) => delay === timeoutMs,
      );
      expect(timeoutCall).toBeGreaterThan(-1);
      expect(clearTimeoutSpy).toHaveBeenCalledWith(
        setTimeoutSpy.mock.results[timeoutCall].value,
      );
      await engine.stop();
    } finally {
      setTimeoutSpy.mockRestore();
      clearTimeoutSpy.mockRestore();
    }
  });

  it('keeps processing unrelated entities while one times out cooperatively', async () => {
    let stalledSignal: AbortSignal | undefined;
    orchestrator.process.mockImplementation(({ entity, signal }) => {
      const result = {
        ok: true,
        completedEntity: entity,
        relations: [],
        errors: [],
        deferredEntities: [],
        state: {},
        refreshKeys: [],
      } as any;

      if (entity.metadata.name === 'stalled') {
        stalledSignal = signal;
        return new Promise(resolve => {
          signal?.addEventListener('abort', () => resolve(result));
        });
      }
      return Promise.resolve(result);
    });

    const logger = mockServices.logger.mock();
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({
        catalog: { processingTimeout: { milliseconds: 20 } },
      }),
      logger,
      processingDatabase: db,
      knex: {} as any,
      orchestrator,
      createHash: () => hash,
      scheduler: mockServices.scheduler(),
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
    });

    const tx = (() => {}) as any;
    db.transaction.mockImplementation(cb => cb(tx));
    db.getProcessableEntities
      .mockImplementation(async () => {
        await engine.stop();
        return { items: [] };
      })
      .mockResolvedValueOnce({
        items: ['stalled', 'normal'].map(name => ({
          entityRef: `location:default/${name}`,
          id: name,
          unprocessedEntity: {
            apiVersion: '1',
            kind: 'Location',
            metadata: { name },
          },
          resultHash: '',
          state: {},
          nextUpdateAt: DateTime.now(),
        })),
      });
    db.listParents.mockResolvedValue({ entityRefs: [] });
    db.updateProcessedEntity.mockResolvedValue({
      relationsChange: { deleted: [], inserted: [] },
    });
    hash.digest.mockReturnValue('the new hash');

    await engine.start();
    // The stalled entity resolves ok: true on abort, which is treated as a
    // failure; only the unrelated entity is persisted as a success, and the
    // pipeline keeps processing it despite the other entity timing out.
    await waitForExpect(() => {
      expect(db.updateProcessedEntity).toHaveBeenCalledTimes(1);
      expect(db.updateProcessedEntityErrors).toHaveBeenCalledTimes(1);
    });
    expect(db.updateProcessedEntity).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ id: 'normal' }),
    );
    expect(db.updateProcessedEntityErrors).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        id: 'stalled',
        errors: expect.stringContaining('Processing timed out after 20ms'),
      }),
    );
    expect(stalledSignal?.aborted).toBe(true);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('timed out'),
    );
    await engine.stop();
  });

  it('does not persist partial output from a run that settles ok after abort', async () => {
    const entity = {
      apiVersion: '1',
      kind: 'Location',
      metadata: { name: 'test' },
    };
    // Simulate a processor that observes the aborted signal and returns
    // early with incomplete output instead of throwing.
    orchestrator.process.mockImplementation(({ signal }) => {
      return new Promise(resolve => {
        signal?.addEventListener('abort', () => {
          resolve({
            ok: true,
            completedEntity: entity,
            relations: [
              {
                type: 'partial',
                source: {
                  kind: 'Location',
                  namespace: 'default',
                  name: 'test',
                },
                target: {
                  kind: 'Component',
                  namespace: 'default',
                  name: 'only-one-child',
                },
              },
            ],
            errors: [],
            deferredEntities: [
              {
                entity: {
                  apiVersion: '1',
                  kind: 'Component',
                  metadata: { name: 'only-one-child' },
                },
                locationKey: 'location-key',
              },
            ],
            state: {},
            refreshKeys: [{ key: 'partial-key' }],
          } as any);
        });
      });
    });

    const onProcessingError = jest.fn();
    const engine = new DefaultCatalogProcessingEngine({
      config: new ConfigReader({
        catalog: { processingTimeout: { milliseconds: 20 } },
      }),
      logger: mockServices.logger.mock(),
      processingDatabase: db,
      knex: { client: { config: { client: 'pg' } } } as any,
      orchestrator,
      createHash: () => hash,
      scheduler: mockServices.scheduler(),
      events: mockServices.events.mock(),
      metrics: metricsServiceMock.mock(),
      onProcessingError,
    });

    db.transaction.mockImplementation(cb => cb((() => {}) as any));
    db.getProcessableEntities
      .mockImplementation(async () => {
        await engine.stop();
        return { items: [] };
      })
      .mockResolvedValueOnce({
        items: [
          {
            entityRef: 'location:default/test',
            id: '1',
            unprocessedEntity: entity,
            resultHash: '',
            state: {},
            nextUpdateAt: DateTime.now(),
          },
        ],
      });
    hash.digest.mockReturnValue('the new hash');

    await engine.start();
    await waitForExpect(() =>
      expect(db.updateProcessedEntityErrors).toHaveBeenCalledTimes(1),
    );

    // The partial output is never persisted as a successful result.
    expect(db.updateProcessedEntity).not.toHaveBeenCalled();
    expect(db.updateProcessedEntityErrors).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        id: '1',
        errors: expect.stringContaining('Processing timed out after 20ms'),
      }),
    );
    await waitForExpect(() =>
      expect(onProcessingError).toHaveBeenCalledTimes(1),
    );
    expect(onProcessingError.mock.calls[0][0].errors).toEqual([
      expect.objectContaining({
        message: 'Processing timed out after 20ms',
      }),
    ]);
    await engine.stop();
  });
});
