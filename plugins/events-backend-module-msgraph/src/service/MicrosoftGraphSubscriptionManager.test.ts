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
import { mockServices } from '@backstage/backend-test-utils';
import type { Config } from '@backstage/config';
import { ConflictError, NotFoundError } from '@backstage/errors';
import { DateTime } from 'luxon';
import type {
  MicrosoftGraphSubscriptionsDatabaseClient,
  MicrosoftGraphSubscriptionsDatabaseOperations,
} from '../database/databaseClient';
import {
  ActiveSubscriptionsCache,
  type MicrosoftGraphClient,
} from './MicrosoftGraphClient';
import { MicrosoftGraphSubscriptionManager } from './MicrosoftGraphSubscriptionManager';
import { hashValidationToken } from './validationToken';

describe('MicrosoftGraphSubscriptionManager', () => {
  let logger: ReturnType<typeof mockServices.logger.mock>;
  let databaseClient: jest.Mocked<MicrosoftGraphSubscriptionsDatabaseClient>;
  let msGraphClient: jest.Mocked<MicrosoftGraphClient>;
  let subscriptionsCache: ActiveSubscriptionsCache;
  let config: Config;
  let target: MicrosoftGraphSubscriptionManager;

  beforeEach(async () => {
    logger = mockServices.logger.mock({
      child: jest.fn().mockImplementation(() => logger),
    });

    databaseClient = {
      insert: jest.fn(),
      getById: jest.fn(),
      findByResource: jest.fn(),
      deleteById: jest.fn(),
      update: jest.fn(),
      transaction: jest.fn(
        async (
          transactionScope: (
            trx: MicrosoftGraphSubscriptionsDatabaseOperations,
          ) => Promise<void>,
        ) => transactionScope(databaseClient),
      ),
    } as unknown as jest.Mocked<MicrosoftGraphSubscriptionsDatabaseClient>;

    subscriptionsCache = {
      find: jest.fn().mockResolvedValue(undefined),
    } as unknown as ActiveSubscriptionsCache;
    msGraphClient = {
      getSubscription: jest.fn(),
      listSubscriptions: jest.fn(),
      createSubscription: jest.fn(),
      deleteSubscription: jest.fn(),
      renewSubscription: jest.fn(),
      createActiveSubscriptionsCache: jest
        .fn()
        .mockReturnValue(subscriptionsCache),
    } as unknown as jest.Mocked<MicrosoftGraphClient>;

    config = mockServices.rootConfig({
      data: {
        events: {
          modules: {
            msgraph: {
              notificationUrl: 'https://example.com/notifications',
              subscriptionResources: ['users', 'groups'],
            },
          },
        },
      },
    });

    target = await MicrosoftGraphSubscriptionManager.fromConfig(config, {
      logger,
      databaseClient,
      msGraphClient,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('throws if unsupported resource is configured', async () => {
    config = mockServices.rootConfig({
      data: {
        events: {
          modules: {
            msgraph: {
              notificationUrl: 'https://example.com/notifications',
              subscriptionResources: ['users', 'unsupported'],
            },
          },
        },
      },
    });
    await expect(
      MicrosoftGraphSubscriptionManager.fromConfig(config, {
        logger,
        databaseClient,
        msGraphClient,
      }),
    ).rejects.toThrow('Unsupported subscription resource unsupported');
  });

  it('fromConfig creates manager with supported resources', async () => {
    const manager = await MicrosoftGraphSubscriptionManager.fromConfig(config, {
      logger,
      databaseClient,
      msGraphClient,
    });
    expect(manager).toBeInstanceOf(MicrosoftGraphSubscriptionManager);
  });

  describe('schedule', () => {
    it('throws if neither schedule nor scheduler is provided', async () => {
      await expect(target.schedule({})).rejects.toThrow(
        'Either schedule or scheduler must be provided.',
      );
    });

    it('runs ensureActiveSubscriptions inside the scheduled task and logs failures', async () => {
      target.ensureActiveSubscriptions = jest
        .fn()
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error('boom'));
      const schedule = { run: jest.fn() };
      await target.schedule({ schedule });
      expect(schedule.run).toHaveBeenCalledWith({
        id: 'ms-graph-subscription-refresh',
        fn: expect.any(Function),
      });
      const { fn } = schedule.run.mock.calls[0][0];

      await expect(fn()).resolves.toBeUndefined();
      expect(target.ensureActiveSubscriptions).toHaveBeenCalledTimes(1);
      expect(logger.error).not.toHaveBeenCalled();

      await expect(fn()).rejects.toThrow('boom');
      expect(logger.error).toHaveBeenCalledWith(
        'MS Graph subscription refresh failed, Error: boom',
        expect.any(Error),
      );
    });

    it('creates a task runner from the scheduler and triggers it immediately', async () => {
      const runner = { run: jest.fn() };
      const scheduler = {
        createScheduledTaskRunner: jest.fn().mockReturnValue(runner),
        triggerTask: jest.fn().mockResolvedValue(undefined),
      };
      await target.schedule({ scheduler: scheduler as any });
      expect(scheduler.createScheduledTaskRunner).toHaveBeenCalledWith(
        expect.objectContaining({ scope: 'global' }),
      );
      expect(runner.run).toHaveBeenCalled();
      expect(scheduler.triggerTask).toHaveBeenCalledWith(
        'ms-graph-subscription-refresh',
      );
      expect(logger.error).not.toHaveBeenCalled();
    });

    it('prefers the provided schedule over the scheduler runner', async () => {
      const schedule = { run: jest.fn() };
      const scheduler = {
        createScheduledTaskRunner: jest.fn(),
        triggerTask: jest.fn().mockResolvedValue(undefined),
      };
      await target.schedule({ schedule, scheduler: scheduler as any });
      expect(schedule.run).toHaveBeenCalled();
      expect(scheduler.createScheduledTaskRunner).not.toHaveBeenCalled();
      expect(scheduler.triggerTask).toHaveBeenCalled();
    });

    it('handles trigger errors', async () => {
      const make = (error: Error) => ({
        createScheduledTaskRunner: jest
          .fn()
          .mockReturnValue({ run: jest.fn() }),
        triggerTask: jest.fn().mockRejectedValue(error),
      });

      await target.schedule({
        scheduler: make(new ConflictError('running')) as any,
      });
      expect(logger.error).not.toHaveBeenCalled();

      const notFound = new NotFoundError('missing');
      await target.schedule({ scheduler: make(notFound) as any });
      expect(logger.error).toHaveBeenCalledWith(
        'Task ms-graph-subscription-refresh not found when trying to trigger it',
        notFound,
      );

      const other = new Error('other');
      await target.schedule({ scheduler: make(other) as any });
      expect(logger.error).toHaveBeenCalledWith(
        'Failed to trigger task ms-graph-subscription-refresh for immediate execution.',
        other,
      );
    });

    it('retries obsolete-subscription cleanup until it succeeds', async () => {
      target.cleanupObsoleteSubscriptions = jest
        .fn()
        .mockRejectedValueOnce(new Error('cleanup failed'))
        .mockResolvedValueOnce(false)
        .mockResolvedValueOnce(true);
      target.ensureActiveSubscriptions = jest.fn();
      const schedule = { run: jest.fn() };
      await target.schedule({ schedule });
      const { fn } = schedule.run.mock.calls[0][0];

      await fn();
      await fn();
      await fn();
      await fn();

      expect(target.cleanupObsoleteSubscriptions).toHaveBeenCalledTimes(4);
      expect(target.ensureActiveSubscriptions).toHaveBeenCalledTimes(4);
      expect(logger.warn).toHaveBeenCalledWith(
        'MS Graph subscription cleanup failed, will retry on next run.',
        expect.any(Error),
      );
    });
  });

  describe('cleanupObsoleteSubscriptions', () => {
    beforeEach(async () => {
      config = mockServices.rootConfig({
        data: {
          events: {
            modules: {
              msgraph: {
                notificationUrl: 'https://example.com/notifications',
                subscriptionResources: ['users'],
              },
            },
          },
        },
      });
      target = await MicrosoftGraphSubscriptionManager.fromConfig(config, {
        logger,
        databaseClient,
        msGraphClient,
      });
    });

    it('deletes subscriptions for resources that are no longer configured', async () => {
      databaseClient.findByResource = jest.fn().mockResolvedValue({
        id: 'groups-subscription',
        expires_at: DateTime.now().plus({ minutes: 20 }).toJSDate(),
      });

      await expect(target.cleanupObsoleteSubscriptions()).resolves.toBe(true);

      expect(databaseClient.findByResource).toHaveBeenCalledWith('groups');
      expect(msGraphClient.deleteSubscription).toHaveBeenCalledWith(
        'groups-subscription',
      );
      expect(databaseClient.deleteById).toHaveBeenCalledWith(
        'groups-subscription',
      );
    });

    it('deletes the database record when Graph no longer has the subscription', async () => {
      databaseClient.findByResource = jest.fn().mockResolvedValue({
        id: 'groups-subscription',
        expires_at: DateTime.now().plus({ minutes: 20 }).toJSDate(),
      });
      msGraphClient.deleteSubscription.mockRejectedValue(
        new NotFoundError('missing'),
      );

      await expect(target.cleanupObsoleteSubscriptions()).resolves.toBe(true);

      expect(databaseClient.deleteById).toHaveBeenCalledWith(
        'groups-subscription',
      );
    });

    it('keeps the database record and reports failure when Graph deletion fails', async () => {
      databaseClient.findByResource = jest.fn().mockResolvedValue({
        id: 'groups-subscription',
        expires_at: DateTime.now().plus({ minutes: 20 }).toJSDate(),
      });
      const error = new Error('Graph unavailable');
      msGraphClient.deleteSubscription.mockRejectedValue(error);

      await expect(target.cleanupObsoleteSubscriptions()).resolves.toBe(false);

      expect(databaseClient.deleteById).not.toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledWith(
        'Failed to delete subscription groups-subscription for resource groups from MS Graph.',
        error,
      );
    });

    it('reports failure when deleting the database record fails', async () => {
      databaseClient.findByResource = jest.fn().mockResolvedValue({
        id: 'groups-subscription',
        expires_at: DateTime.now().plus({ minutes: 20 }).toJSDate(),
      });
      const error = new Error('database unavailable');
      databaseClient.deleteById.mockRejectedValue(error);

      await expect(target.cleanupObsoleteSubscriptions()).resolves.toBe(false);

      expect(logger.warn).toHaveBeenCalledWith(
        'Failed to delete subscription record for resource groups from DB.',
        error,
      );
    });
  });

  describe('ensureActiveSubscriptions', () => {
    it('calls ensureActiveResourceSubscription for each resource', async () => {
      target.ensureActiveResourceSubscription = jest.fn();
      await target.ensureActiveSubscriptions();
      expect(target.ensureActiveResourceSubscription).toHaveBeenCalledTimes(2);
      expect(target.ensureActiveResourceSubscription).toHaveBeenCalledWith(
        'users',
        subscriptionsCache,
      );
      expect(target.ensureActiveResourceSubscription).toHaveBeenCalledWith(
        'groups',
        subscriptionsCache,
      );
    });

    it('waits for all resource refreshes before rejecting', async () => {
      let rejectUsers!: (error: Error) => void;
      let resolveGroups!: () => void;
      const usersRefresh = new Promise<void>((_, reject) => {
        rejectUsers = reject;
      });
      const groupsRefresh = new Promise<void>(resolve => {
        resolveGroups = resolve;
      });
      target.ensureActiveResourceSubscription = jest
        .fn()
        .mockReturnValueOnce(usersRefresh)
        .mockReturnValueOnce(groupsRefresh);

      let settled = false;
      const refresh = target.ensureActiveSubscriptions();
      refresh.then(
        () => {
          settled = true;
        },
        () => {
          settled = true;
        },
      );

      const error = new Error('users refresh failed');
      rejectUsers(error);
      await new Promise(resolve => setImmediate(resolve));

      expect(settled).toBe(false);

      resolveGroups();
      await expect(refresh).rejects.toBe(error);
    });
  });

  describe('ensureActiveResourceSubscription', () => {
    const ensureActiveResourceSubscription = (resource: string) =>
      target.ensureActiveResourceSubscription(resource, subscriptionsCache);

    it('does nothing if subscription is valid', async () => {
      databaseClient.findByResource = jest.fn().mockResolvedValue({
        id: 'subid',
        expires_at: DateTime.now().plus({ minutes: 20 }).toJSDate(),
      });

      msGraphClient.getSubscription = jest.fn().mockResolvedValue({
        expirationDateTime: DateTime.now().plus({ minutes: 20 }).toISO(),
        notificationUrl: 'https://example.com/notifications',
      });

      await ensureActiveResourceSubscription('users');
      expect(databaseClient.findByResource).toHaveBeenCalledWith('users');
      expect(msGraphClient.getSubscription).toHaveBeenCalledWith('subid');
      expect(databaseClient.deleteById).not.toHaveBeenCalled();
      expect(databaseClient.insert).not.toHaveBeenCalled();
      expect(databaseClient.update).not.toHaveBeenCalled();
      expect(msGraphClient.createSubscription).not.toHaveBeenCalled();
      expect(msGraphClient.deleteSubscription).not.toHaveBeenCalled();
      expect(msGraphClient.renewSubscription).not.toHaveBeenCalled();
    });

    it('creates and persists new subscription if existing not found in DB', async () => {
      databaseClient.findByResource = jest.fn().mockResolvedValue(undefined);

      const expirationDateTime = DateTime.now()
        .plus({ minutes: 45 })
        .toUTC()
        .toISO();
      msGraphClient.createSubscription.mockResolvedValue({
        id: 'subid',
        expirationDateTime,
      });
      await ensureActiveResourceSubscription('users');
      expect(msGraphClient.createSubscription).toHaveBeenCalledWith({
        resource: 'users',
        changeType: 'updated,deleted',
        validationToken: expect.any(String),
        expirationDateTime: expect.any(Date),
        notificationUrl: 'https://example.com/notifications',
      });

      expect(databaseClient.insert).toHaveBeenCalledWith({
        id: 'subid',
        resource: 'users',
        expires_at: new Date(expirationDateTime),
        token_hash: expect.any(String),
        token_salt: expect.any(String),
      });

      expect(logger.debug).toHaveBeenCalledWith(
        "No subscription record for resource 'users' exists in the database. Checking MS Graph for existing subscription...",
      );
      expect(logger.debug).toHaveBeenCalledWith(
        "No subscription for resource 'users' exists in MS Graph.",
      );
      expect(logger.debug).toHaveBeenCalledWith(
        "No valid subscription for resource 'users' exists.",
      );

      expect(databaseClient.deleteById).not.toHaveBeenCalled();
      expect(msGraphClient.deleteSubscription).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        "Created new subscription subid for resource 'users'.",
      );
    });

    it('restores a valid Graph subscription missing from the database', async () => {
      databaseClient.findByResource.mockResolvedValue(undefined);
      const graphSubscription = {
        id: 'existing-subscription',
        resource: 'users',
        notificationUrl: 'https://example.com/notifications',
        changeType: 'updated,deleted',
        clientState: 'existing-client-state',
        expirationDateTime: DateTime.now().plus({ minutes: 45 }).toISO(),
      };
      jest.mocked(subscriptionsCache.find).mockResolvedValue(graphSubscription);
      msGraphClient.getSubscription.mockResolvedValue(graphSubscription);

      await ensureActiveResourceSubscription('users');

      expect(subscriptionsCache.find).toHaveBeenCalledWith({
        resource: 'users',
        changeType: 'updated,deleted',
      });
      expect(databaseClient.insert).toHaveBeenCalledTimes(1);
      const [record] = databaseClient.insert.mock.calls[0];
      expect(record).toEqual(
        expect.objectContaining({
          id: 'existing-subscription',
          resource: 'users',
          expires_at: new Date(graphSubscription.expirationDateTime!),
        }),
      );
      expect(record.token_hash).toBe(
        hashValidationToken({
          token: graphSubscription.clientState,
          salt: record.token_salt,
        }),
      );
      expect(msGraphClient.createSubscription).not.toHaveBeenCalled();
      expect(msGraphClient.deleteSubscription).not.toHaveBeenCalled();
      expect(msGraphClient.renewSubscription).not.toHaveBeenCalled();
    });

    it('replaces a Graph subscription with an old notification URL when the database record is missing', async () => {
      databaseClient.findByResource.mockResolvedValue(undefined);
      const expirationDateTime = DateTime.now().plus({ minutes: 45 }).toISO();
      const graphSubscription = {
        id: 'old-subscription',
        resource: 'users',
        notificationUrl: 'https://old.example.com/notifications',
        changeType: 'updated,deleted',
        clientState: 'existing-client-state',
        expirationDateTime,
      };
      msGraphClient.listSubscriptions.mockResolvedValue([graphSubscription]);
      msGraphClient.getSubscription.mockResolvedValue(graphSubscription);
      msGraphClient.createSubscription.mockResolvedValue({
        id: 'replacement-subscription',
        expirationDateTime,
      });

      await target.ensureActiveResourceSubscription(
        'users',
        new ActiveSubscriptionsCache(msGraphClient),
      );

      expect(msGraphClient.deleteSubscription).toHaveBeenCalledWith(
        'old-subscription',
      );
      expect(
        msGraphClient.deleteSubscription.mock.invocationCallOrder[0],
      ).toBeLessThan(
        msGraphClient.createSubscription.mock.invocationCallOrder[0],
      );
      expect(msGraphClient.createSubscription).toHaveBeenCalledWith(
        expect.objectContaining({
          resource: 'users',
          changeType: 'updated,deleted',
          notificationUrl: 'https://example.com/notifications',
        }),
      );
      expect(databaseClient.insert).toHaveBeenCalledTimes(1);
      expect(databaseClient.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'replacement-subscription',
          resource: 'users',
        }),
      );
    });

    it('replaces a valid Graph subscription without a client state', async () => {
      databaseClient.findByResource.mockResolvedValue(undefined);
      jest.mocked(subscriptionsCache.find).mockResolvedValue({
        id: 'unrecoverable-subscription',
      });
      msGraphClient.getSubscription.mockResolvedValue({
        id: 'unrecoverable-subscription',
        resource: 'users',
        notificationUrl: 'https://example.com/notifications',
        changeType: 'updated,deleted',
        expirationDateTime: DateTime.now().plus({ minutes: 45 }).toISO(),
      });
      msGraphClient.createSubscription.mockResolvedValue({
        id: 'replacement-subscription',
        expirationDateTime: DateTime.now().plus({ minutes: 45 }).toISO(),
      });

      await ensureActiveResourceSubscription('users');

      expect(databaseClient.insert).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'replacement-subscription' }),
      );
      expect(msGraphClient.deleteSubscription).toHaveBeenCalledWith(
        'unrecoverable-subscription',
      );
      expect(logger.warn).toHaveBeenCalledWith(
        "Subscription unrecoverable-subscription for resource 'users' exists in MS Graph but has no clientState. Cannot create a record in the database.",
      );
    });

    it('deletes a newly created subscription if persisting it fails', async () => {
      databaseClient.findByResource = jest.fn().mockResolvedValue(undefined);
      msGraphClient.createSubscription.mockResolvedValue({
        id: 'subid',
        expirationDateTime: DateTime.now().plus({ minutes: 45 }).toISO(),
      });
      const error = new Error('database unavailable');
      databaseClient.insert.mockRejectedValue(error);

      await expect(ensureActiveResourceSubscription('users')).rejects.toBe(
        error,
      );

      expect(msGraphClient.deleteSubscription).toHaveBeenCalledWith('subid');
      expect(logger.warn).toHaveBeenCalledWith(
        "Failed to persist subscription subid for resource 'users' in DB. Cleaning up MS Graph subscription.",
        error,
      );
      expect(logger.info).not.toHaveBeenCalledWith(
        "Created new subscription subid for resource 'users'.",
      );
    });

    it.each([
      [new Error('Graph unavailable'), true],
      [new NotFoundError('missing'), false],
    ])(
      'preserves the database error when cleanup fails with %p',
      async (cleanupError, shouldLogError) => {
        databaseClient.findByResource = jest.fn().mockResolvedValue(undefined);
        msGraphClient.createSubscription.mockResolvedValue({
          id: 'subid',
          expirationDateTime: DateTime.now().plus({ minutes: 45 }).toISO(),
        });
        const error = new Error('database unavailable');
        databaseClient.insert.mockRejectedValue(error);
        msGraphClient.deleteSubscription.mockRejectedValue(cleanupError);

        await expect(ensureActiveResourceSubscription('users')).rejects.toBe(
          error,
        );

        expect(msGraphClient.deleteSubscription).toHaveBeenCalledWith('subid');
        expect(logger.error).toHaveBeenCalledTimes(shouldLogError ? 1 : 0);
      },
    );

    it('recreates expired subscription if found in DB', async () => {
      databaseClient.findByResource = jest.fn().mockResolvedValue({
        id: 'old_id',
        expires_at: DateTime.now().minus({ minutes: 20 }).toJSDate(),
      });
      msGraphClient.getSubscription = jest.fn().mockResolvedValue({
        expirationDateTime: DateTime.now().minus({ minutes: 20 }).toISO(),
        notificationUrl: 'https://example.com/notifications',
      });

      msGraphClient.createSubscription = jest.fn().mockResolvedValue({
        id: 'new_id',
        expirationDateTime: DateTime.now().toISO(),
      });

      msGraphClient.deleteSubscription = jest.fn().mockResolvedValue(undefined);

      await ensureActiveResourceSubscription('users');

      expect(logger.debug).toHaveBeenCalledWith(
        "Subscription old_id for resource 'users' has expired.",
      );
      expect(logger.debug).toHaveBeenCalledWith(
        "No valid subscription for resource 'users' exists.",
      );
      expect(msGraphClient.createSubscription).toHaveBeenCalledWith({
        resource: 'users',
        changeType: 'updated,deleted',
        validationToken: expect.any(String),
        expirationDateTime: expect.any(Date),
        notificationUrl: 'https://example.com/notifications',
      });
      expect(databaseClient.deleteById).toHaveBeenCalledWith('old_id');
      expect(msGraphClient.deleteSubscription).toHaveBeenCalledWith('old_id');
      expect(databaseClient.insert).toHaveBeenCalledWith({
        id: 'new_id',
        resource: 'users',
        expires_at: expect.any(Date),
        token_hash: expect.any(String),
        token_salt: expect.any(String),
      });
    });

    it('renews a subscription that is about to expire', async () => {
      databaseClient.findByResource = jest.fn().mockResolvedValue({
        id: 'old_id',
        expires_at: DateTime.now().plus({ minutes: 5 }).toJSDate(),
      });
      msGraphClient.getSubscription = jest.fn().mockResolvedValue({
        expirationDateTime: DateTime.now().plus({ minutes: 5 }).toISO(),
        notificationUrl: 'https://example.com/notifications',
      });
      msGraphClient.renewSubscription = jest.fn().mockResolvedValue({
        id: 'old_id',
        expirationDateTime: DateTime.now().plus({ hours: 1 }).toISO(),
      });

      await ensureActiveResourceSubscription('users');

      expect(logger.debug).toHaveBeenCalledWith(
        "Renewing expiring subscription for resource 'users'.",
      );
      expect(msGraphClient.renewSubscription).toHaveBeenCalledWith({
        subscriptionId: 'old_id',
        expirationDateTime: expect.any(Date),
      });
      expect(databaseClient.update).toHaveBeenCalledWith({
        id: 'old_id',
        expires_at: expect.any(Date),
      });
      expect(databaseClient.deleteById).not.toHaveBeenCalled();
      expect(databaseClient.insert).not.toHaveBeenCalled();
      expect(msGraphClient.deleteSubscription).not.toHaveBeenCalled();
      expect(msGraphClient.createSubscription).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        "Subscription old_id for resource 'users' renewed.",
      );
    });

    it('recreates an expiring subscription with an incorrect notification URL', async () => {
      databaseClient.findByResource = jest.fn().mockResolvedValue({
        id: 'old_id',
        expires_at: DateTime.now().plus({ minutes: 5 }).toJSDate(),
      });
      msGraphClient.getSubscription = jest.fn().mockResolvedValue({
        expirationDateTime: DateTime.now().plus({ minutes: 5 }).toISO(),
        notificationUrl: 'https://wrong.example.com/notifications',
      });
      msGraphClient.createSubscription.mockResolvedValue({
        id: 'new_id',
        expirationDateTime: DateTime.now().plus({ hours: 1 }).toISO(),
      });

      await ensureActiveResourceSubscription('users');

      expect(msGraphClient.renewSubscription).not.toHaveBeenCalled();
      expect(msGraphClient.deleteSubscription).toHaveBeenCalledWith('old_id');
      expect(databaseClient.deleteById).toHaveBeenCalledWith('old_id');
      expect(databaseClient.insert).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'new_id', resource: 'users' }),
      );
    });

    it.each([
      [
        undefined,
        "Subscription for resource 'users' does not exist in MSGraph.",
      ],
      [
        {
          expirationDateTime: DateTime.now().plus({ minutes: 30 }).toISO(),
          notificationUrl: 'https://wrong.example.com/notifications',
        },
        "Subscription old_id for resource 'users' has incorrect notification URL.",
      ],
    ])(
      'recreates subscription when Graph returns %j',
      async (subscription, message) => {
        databaseClient.findByResource = jest.fn().mockResolvedValue({
          id: 'old_id',
          expires_at: DateTime.now().plus({ minutes: 30 }).toJSDate(),
        });
        msGraphClient.getSubscription = jest
          .fn()
          .mockResolvedValue(subscription);
        msGraphClient.createSubscription.mockResolvedValue({
          id: 'new_id',
          expirationDateTime: DateTime.now().plus({ hours: 1 }).toISO(),
        });
        msGraphClient.deleteSubscription.mockResolvedValue(undefined);

        await ensureActiveResourceSubscription('users');

        expect(logger.debug).toHaveBeenCalledWith(message);
        expect(databaseClient.deleteById).toHaveBeenCalledWith('old_id');
        expect(databaseClient.insert).toHaveBeenCalled();
        expect(msGraphClient.deleteSubscription).toHaveBeenCalledWith('old_id');
      },
    );

    it('preserves the subscription if reading it fails with a non-NotFoundError', async () => {
      databaseClient.findByResource = jest.fn().mockResolvedValue({
        id: 'old_id',
        expires_at: DateTime.now().plus({ minutes: 30 }).toJSDate(),
      });
      const error = new Error('Graph unavailable');
      msGraphClient.getSubscription = jest.fn().mockRejectedValue(error);

      await expect(ensureActiveResourceSubscription('users')).rejects.toThrow(
        error,
      );

      expect(logger.warn).toHaveBeenCalledWith(
        'Error fetching subscription old_id from MS Graph.',
        error,
      );
      expect(databaseClient.deleteById).not.toHaveBeenCalled();
      expect(databaseClient.insert).not.toHaveBeenCalled();
      expect(msGraphClient.createSubscription).not.toHaveBeenCalled();
      expect(msGraphClient.deleteSubscription).not.toHaveBeenCalled();
    });

    it('recreates the subscription if reading it fails with a NotFoundError', async () => {
      databaseClient.findByResource = jest.fn().mockResolvedValue({
        id: 'old_id',
        expires_at: DateTime.now().plus({ minutes: 30 }).toJSDate(),
      });
      const error = new NotFoundError('missing');
      msGraphClient.getSubscription = jest.fn().mockRejectedValue(error);
      msGraphClient.createSubscription.mockResolvedValue({
        id: 'new_id',
        expirationDateTime: DateTime.now().plus({ hours: 1 }).toISO(),
      });

      await ensureActiveResourceSubscription('users');

      expect(logger.warn).toHaveBeenCalledWith(
        'Error fetching subscription old_id from MS Graph.',
        error,
      );
      expect(databaseClient.deleteById).toHaveBeenCalledWith('old_id');
      expect(databaseClient.insert).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'new_id', resource: 'users' }),
      );
      expect(msGraphClient.createSubscription).toHaveBeenCalled();
      expect(msGraphClient.deleteSubscription).toHaveBeenCalledWith('old_id');
    });

    it('logs a warning if cleaning up the old subscription fails', async () => {
      databaseClient.findByResource = jest.fn().mockResolvedValue({
        id: 'old_id',
        expires_at: DateTime.now().minus({ minutes: 20 }).toJSDate(),
      });
      msGraphClient.getSubscription = jest.fn().mockResolvedValue({
        expirationDateTime: DateTime.now().minus({ minutes: 20 }).toISO(),
        notificationUrl: 'https://example.com/notifications',
      });
      msGraphClient.createSubscription.mockResolvedValue({
        id: 'new_id',
        expirationDateTime: DateTime.now().plus({ hours: 1 }).toISO(),
      });
      const error = new Error('delete failed');
      msGraphClient.deleteSubscription.mockRejectedValue(error);

      await ensureActiveResourceSubscription('users');
      await new Promise(resolve => setImmediate(resolve));

      expect(logger.warn).toHaveBeenCalledWith(
        'Error deleting old subscription old_id.',
        error,
      );
      expect(databaseClient.deleteById).toHaveBeenCalledWith('old_id');
      expect(databaseClient.insert).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'new_id', resource: 'users' }),
      );
    });
  });
});
