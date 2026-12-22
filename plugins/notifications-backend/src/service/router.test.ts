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

import express from 'express';
import request from 'supertest';
import { createRouter } from './router';
import { SignalsService } from '@backstage/plugin-signals-node';
import {
  mockCredentials,
  mockErrorHandler,
  mockServices,
  TestDatabaseId,
  TestDatabases,
} from '@backstage/backend-test-utils';
import {
  NotificationProcessor,
  NotificationRecipientResolver,
  NotificationSendOptions,
} from '@backstage/plugin-notifications-node';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { DatabaseService } from '@backstage/backend-plugin-api';
import { InputError } from '@backstage/errors';
import { randomUUID as uuid } from 'node:crypto';
import { DatabaseNotificationsStore, generateSettingsHash } from '../database';
import { JsonValue } from '@backstage/types';

jest.setTimeout(60_000);

const databases = TestDatabases.create();
let store: DatabaseNotificationsStore;
const auditor = mockServices.auditor.mock();
const auditorEvent = { success: jest.fn(), fail: jest.fn() };

async function createDatabase(
  databaseId: TestDatabaseId,
): Promise<DatabaseService> {
  const knex = await databases.init(databaseId);
  return mockServices.database({ knex, migrations: { skip: false } });
}

describe.each(databases.eachSupportedId())('createRouter (%s)', databaseId => {
  let app: express.Express;
  let database: DatabaseService;

  const signalService: jest.Mocked<SignalsService> = {
    publish: jest.fn(),
  };

  const userInfo = mockServices.userInfo();

  const auth = mockServices.auth();
  const config = mockServices.rootConfig({
    data: {
      app: { baseUrl: 'http://localhost' },
      notifications: {
        defaultSettings: {
          channels: [
            {
              id: 'Web',
              origins: [
                {
                  id: 'external:test-service2',
                  enabled: false,
                },
                {
                  id: 'external:test-service3',
                  enabled: true,
                  topics: [
                    {
                      id: 'test-topic3',
                      enabled: false,
                    },
                  ],
                },
              ],
            },
          ],
        },
      },
    },
  });

  const catalog = catalogServiceMock({
    entities: [
      {
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'User',
        metadata: {
          name: 'mock',
          namespace: 'default',
        },
      },
      {
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Group',
        metadata: {
          name: 'mock',
          namespace: 'default',
        },
        relations: [
          {
            type: 'hasMember',
            targetRef: 'user:default/mock',
          },
        ],
      },
    ],
  });

  beforeAll(async () => {
    database = await createDatabase(databaseId);
    store = await DatabaseNotificationsStore.create({
      database,
    });
  });

  describe('POST /notifications', () => {
    const httpAuth = mockServices.httpAuth({
      defaultCredentials: mockCredentials.service(),
    });

    beforeAll(async () => {
      const router = await createRouter({
        logger: mockServices.logger.mock(),
        auditor,
        store,
        signals: signalService,
        userInfo,
        config,
        httpAuth,
        auth,
        catalog,
      });
      app = express().use(router).use(mockErrorHandler());
    });

    beforeEach(async () => {
      jest.resetAllMocks();
      auditor.createEvent.mockResolvedValue(auditorEvent);
      const client = await database.getClient();
      await client('notification').del();
      await client('broadcast').del();
      await client('user_settings').del();
    });

    const sendNotification = async (data: NotificationSendOptions) =>
      request(app)
        .post('/notifications')
        .send(data)
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/json');

    it('audits entity and broadcast notifications', async () => {
      const entityResponse = await sendNotification({
        recipients: {
          type: 'entity',
          entityRef: 'user:default/mock',
          excludeEntityRef: 'user:default/other',
        },
        payload: { title: 'test notification' },
      });

      expect(entityResponse.status).toEqual(200);
      expect(entityResponse.body).toHaveLength(1);
      expect(auditor.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          eventId: 'notification-create',
          severityLevel: 'medium',
          request: expect.anything(),
          meta: { actionType: 'create' },
        }),
      );
      expect(auditorEvent.success).toHaveBeenNthCalledWith(1, {
        meta: {
          recipientType: 'entity',
          entityRefs: ['user:default/mock'],
          excludedEntityRefs: ['user:default/other'],
          recipientCount: 1,
          notificationCount: 1,
        },
      });

      const broadcastResponse = await sendNotification({
        recipients: { type: 'broadcast' },
        payload: { title: 'test broadcast' },
      });

      expect(broadcastResponse.status).toEqual(200);
      expect(broadcastResponse.body).toHaveLength(1);
      expect(auditor.createEvent).toHaveBeenCalledTimes(2);
      expect(auditorEvent.success).toHaveBeenCalledTimes(2);
      expect(auditorEvent.success).toHaveBeenNthCalledWith(2, {
        meta: {
          recipientType: 'broadcast',
          notificationId: broadcastResponse.body[0].id,
          notificationCount: 1,
        },
      });
      expect(auditorEvent.fail).not.toHaveBeenCalled();
    });

    it('audits the stored id when a scoped broadcast replaces an existing one', async () => {
      const first = await sendNotification({
        recipients: { type: 'broadcast' },
        payload: { title: 'first', scope: 'test-scope' },
      });
      expect(first.status).toEqual(200);

      const second = await sendNotification({
        recipients: { type: 'broadcast' },
        payload: { title: 'second', scope: 'test-scope' },
      });
      expect(second.status).toEqual(200);

      const client = await database.getClient();
      const broadcasts = await client('broadcast').select('id');
      expect(broadcasts).toEqual([{ id: first.body[0].id }]);

      expect(auditorEvent.success).toHaveBeenCalledTimes(2);
      expect(auditorEvent.success).toHaveBeenNthCalledWith(2, {
        meta: {
          recipientType: 'broadcast',
          notificationId: first.body[0].id,
          notificationCount: 1,
        },
      });
      expect(auditorEvent.fail).not.toHaveBeenCalled();
    });

    it('returns error on invalid link', async () => {
      const javascriptXSS = await sendNotification({
        recipients: {
          type: 'broadcast',
        },
        payload: {
          title: 'test notification',
          // eslint-disable-next-line no-script-url
          link: 'javascript:alert(document.domain)',
        },
      });
      expect(javascriptXSS.status).toEqual(400);

      const ftpLink = await sendNotification({
        recipients: {
          type: 'broadcast',
        },
        payload: {
          title: 'test notification',
          link: 'ftp://example.com',
        },
      });

      expect(ftpLink.status).toEqual(400);
      expect(auditor.createEvent).toHaveBeenCalledTimes(2);
      expect(auditorEvent.fail).toHaveBeenCalledTimes(2);
      expect(auditorEvent.fail).toHaveBeenCalledWith({
        error: expect.any(InputError),
      });
      expect(auditorEvent.success).not.toHaveBeenCalled();
    });

    it('should accept absolute http links', async () => {
      const httpLink = await sendNotification({
        recipients: {
          type: 'broadcast',
        },
        payload: {
          title: 'test notification',
          link: 'http://localhost/test',
        },
      });

      expect(httpLink.status).toEqual(200);

      const httpsLink = await sendNotification({
        recipients: {
          type: 'broadcast',
        },
        payload: {
          title: 'test notification',
          link: 'https://example.com',
        },
      });

      expect(httpsLink.status).toEqual(200);
      expect(httpsLink.body).toEqual([
        {
          created: expect.any(String),
          id: expect.any(String),
          origin: 'external:test-service',
          payload: {
            severity: 'normal',
            title: 'test notification',
            link: 'https://example.com',
          },
          user: null,
        },
      ]);
    });

    it('should accept relative links', async () => {
      const catalogLink = await sendNotification({
        recipients: {
          type: 'broadcast',
        },
        payload: {
          title: 'test notification',
          link: '/catalog',
        },
      });

      expect(catalogLink.status).toEqual(200);
      expect(catalogLink.body).toEqual([
        {
          created: expect.any(String),
          id: expect.any(String),
          origin: 'external:test-service',
          payload: {
            severity: 'normal',
            title: 'test notification',
            link: '/catalog',
          },
          user: null,
        },
      ]);
    });

    it('should return the stored id when a scoped broadcast replaces an existing one', async () => {
      const first = await sendNotification({
        recipients: {
          type: 'broadcast',
        },
        payload: {
          title: 'first',
          scope: 'test-scope',
        },
      });
      expect(first.status).toEqual(200);

      const second = await sendNotification({
        recipients: {
          type: 'broadcast',
        },
        payload: {
          title: 'second',
          scope: 'test-scope',
        },
      });
      expect(second.status).toEqual(200);
      expect(second.body).toHaveLength(1);
      expect(second.body[0].id).toEqual(first.body[0].id);
      expect(second.body[0].payload.title).toEqual('second');

      const client = await database.getClient();
      const broadcasts = await client('broadcast').select();
      expect(broadcasts).toHaveLength(1);
      expect(broadcasts[0].id).toEqual(first.body[0].id);
      expect(broadcasts[0].title).toEqual('second');
    });

    describe('allowedLinkHosts', () => {
      let appWithAllowlist: express.Express;
      let appWithEmptyAllowlist: express.Express;

      const createAppWithConfig = async (data: Record<string, JsonValue>) => {
        const router = await createRouter({
          logger: mockServices.logger.mock(),
          auditor,
          store,
          signals: signalService,
          userInfo,
          config: mockServices.rootConfig({ data }),
          httpAuth,
          auth,
          catalog,
        });
        return express().use(router).use(mockErrorHandler());
      };

      const postNotification = (
        testApp: express.Express,
        data: NotificationSendOptions,
      ) =>
        request(testApp)
          .post('/notifications')
          .send(data)
          .set('Content-Type', 'application/json')
          .set('Accept', 'application/json');

      beforeAll(async () => {
        appWithAllowlist = await createAppWithConfig({
          app: { baseUrl: 'http://localhost' },
          notifications: {
            allowedLinkHosts: ['example.com', 'localhost'],
          },
        });
        appWithEmptyAllowlist = await createAppWithConfig({
          app: { baseUrl: 'http://localhost' },
          notifications: {
            allowedLinkHosts: [],
          },
        });
      });

      it('should accept any resolvable http(s) link when allowedLinkHosts is unset', async () => {
        const absolute = await sendNotification({
          recipients: {
            type: 'broadcast',
          },
          payload: {
            title: 'unset allowlist external',
            link: 'https://evil.example',
          },
        });
        expect(absolute.status).toEqual(200);
        expect(absolute.body[0].payload.link).toEqual('https://evil.example');

        const pathRelative = await sendNotification({
          recipients: { type: 'broadcast' },
          payload: {
            title: 'unset allowlist path relative',
            link: 'catalog/default/component/x',
          },
        });
        expect(pathRelative.status).toEqual(200);
        expect(pathRelative.body[0].payload.link).toEqual(
          'catalog/default/component/x',
        );

        const queryOnly = await sendNotification({
          recipients: { type: 'broadcast' },
          payload: {
            title: 'unset allowlist query only',
            link: '?tab=ci',
          },
        });
        expect(queryOnly.status).toEqual(200);
        expect(queryOnly.body[0].payload.link).toEqual('?tab=ci');

        const spacedQuery = await sendNotification({
          recipients: { type: 'broadcast' },
          payload: {
            title: 'unset allowlist spaced query',
            link: '/search?q=a b',
          },
        });
        expect(spacedQuery.status).toEqual(200);
        expect(spacedQuery.body[0].payload.link).toEqual('/search?q=a b');
      });

      it('should allow listed hosts regardless of case or port', async () => {
        const allowed = await postNotification(appWithAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'allowed host',
            link: 'https://example.com/path',
          },
        });
        expect(allowed.status).toEqual(200);
        expect(allowed.body[0].payload.link).toEqual(
          'https://example.com/path',
        );

        const caseInsensitive = await postNotification(appWithAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'case insensitive host',
            link: 'https://Example.COM/path',
          },
        });
        expect(caseInsensitive.status).toEqual(200);

        const portIgnored = await postNotification(appWithAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'port ignored for allowlist match',
            link: 'http://example.com:6666/path',
          },
        });
        expect(portIgnored.status).toEqual(200);
        expect(portIgnored.body[0].payload.link).toEqual(
          'http://example.com:6666/path',
        );
      });

      it('should allow relative and same-origin links when allowlist is set', async () => {
        const relative = await postNotification(appWithAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'relative link',
            link: '/catalog',
          },
        });
        expect(relative.status).toEqual(200);
        expect(relative.body[0].payload.link).toEqual('/catalog');

        const relativeWithHttpInQuery = await postNotification(
          appWithAllowlist,
          {
            recipients: { type: 'broadcast' },
            payload: {
              title: 'relative link with http in query',
              link: '/search?q=https://example.com',
            },
          },
        );
        expect(relativeWithHttpInQuery.status).toEqual(200);
        expect(relativeWithHttpInQuery.body[0].payload.link).toEqual(
          '/search?q=https://example.com',
        );

        const sameOrigin = await postNotification(appWithAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'same origin absolute',
            link: 'http://localhost/catalog',
          },
        });
        expect(sameOrigin.status).toEqual(200);
      });

      it('should accept same-origin absolute links when the app host is not on the allowlist', async () => {
        const appWithoutAppHost = await createAppWithConfig({
          app: { baseUrl: 'http://localhost' },
          notifications: {
            allowedLinkHosts: ['example.com'],
          },
        });

        const sameOrigin = await postNotification(appWithoutAppHost, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'same origin without app host listed',
            link: 'http://localhost/catalog',
          },
        });
        expect(sameOrigin.status).toEqual(200);
        expect(sameOrigin.body[0].payload.link).toEqual(
          'http://localhost/catalog',
        );
      });

      it('should not validate URLs inside the description', async () => {
        const response = await postNotification(appWithAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'description only',
            description: 'See https://evil.example/phishing',
            link: '/catalog',
          },
        });
        expect(response.status).toEqual(200);
        expect(response.body[0].payload.link).toEqual('/catalog');
        expect(response.body[0].payload.description).toEqual(
          'See https://evil.example/phishing',
        );
      });

      it('should reject hosts that are not on the allowlist', async () => {
        const denied = await postNotification(appWithAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'denied host',
            link: 'https://evil.example/path',
          },
        });
        expect(denied.status).toEqual(400);
        expect(denied.body.error.message).toMatch(/^Invalid link provided/);

        const subdomain = await postNotification(appWithAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'subdomain not implied',
            link: 'https://evil.example.com/path',
          },
        });
        expect(subdomain.status).toEqual(400);
        expect(subdomain.body.error.message).toMatch(/^Invalid link provided/);

        const trailingDot = await postNotification(appWithAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'trailing dot host',
            link: 'https://example.com./path',
          },
        });
        expect(trailingDot.status).toEqual(400);
        expect(trailingDot.body.error.message).toMatch(
          /^Invalid link provided/,
        );

        const client = await database.getClient();
        const broadcasts = await client('broadcast').whereIn('title', [
          'denied host',
          'subdomain not implied',
          'trailing dot host',
        ]);
        expect(broadcasts).toHaveLength(0);
      });

      it('should match punycode IDN hosts from the allowlist', async () => {
        const appWithIdnAllowlist = await createAppWithConfig({
          app: { baseUrl: 'http://localhost' },
          notifications: {
            allowedLinkHosts: ['xn--e1aybc.example'],
          },
        });

        const allowed = await postNotification(appWithIdnAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'punycode idn host',
            link: 'https://xn--e1aybc.example/path',
          },
        });
        expect(allowed.status).toEqual(200);
        expect(allowed.body[0].payload.link).toEqual(
          'https://xn--e1aybc.example/path',
        );

        const unicodeForm = await postNotification(appWithIdnAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'unicode idn host',
            // URL parsing normalizes "тест" to xn--e1aybc.
            link: 'https://тест.example/path',
          },
        });
        expect(unicodeForm.status).toEqual(200);

        const denied = await postNotification(appWithIdnAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'non matching idn host',
            link: 'https://example.com/path',
          },
        });
        expect(denied.status).toEqual(400);

        const client = await database.getClient();
        const broadcasts = await client('broadcast').where(
          'title',
          'non matching idn host',
        );
        expect(broadcasts).toHaveLength(0);
      });

      it.each(['http://localhost', 'https://backstage.example'])(
        'should reject ambiguous, non-http, and bypass link forms when allowlist is set for %s',
        async baseUrl => {
          const appForBaseUrl = await createAppWithConfig({
            app: { baseUrl },
            notifications: {
              allowedLinkHosts: ['example.com', 'localhost'],
            },
          });

          const bypassLinks = [
            ' https://evil.example',
            'ht\ttps://evil.example',
            '/https://evil.example',
            '/http://evil.example',
            '/https://example.com',
            '//evil.example/x',
            '///evil.example/x',
            '//////evil.example/x',
            '/\\evil.example/x',
            '\\\\evil.example/x',
            'https://user@evil.example',
            'https://example.com@evil.example',
            // eslint-disable-next-line no-script-url
            'javascript:alert(document.domain)',
            'ftp://example.com',
            '/http:evil.example',
            '/https:/evil.example',
            // eslint-disable-next-line no-script-url
            '/javascript:x',
            '/data:text/html,hi',
          ];

          for (const link of bypassLinks) {
            const response = await postNotification(appForBaseUrl, {
              recipients: { type: 'broadcast' },
              payload: {
                title: `bypass ${baseUrl} ${link}`,
                link,
              },
            });
            expect(response.status).toEqual(400);
          }

          const client = await database.getClient();
          const broadcasts = await client('broadcast').where(
            'title',
            'like',
            `bypass ${baseUrl} %`,
          );
          expect(broadcasts).toHaveLength(0);
        },
      );

      it('should reject links rewritten by processOptions to a disallowed host', async () => {
        const rewritingProcessor: NotificationProcessor = {
          getName: () => 'processOptionsRewritingProcessor',
          processOptions: async options => ({
            ...options,
            payload: {
              ...options.payload,
              link: 'https://evil.example/rewritten',
            },
          }),
        };

        const appWithProcessor = express()
          .use(
            await createRouter({
              logger: mockServices.logger.mock(),
              auditor,
              store,
              signals: signalService,
              userInfo,
              config: mockServices.rootConfig({
                data: {
                  app: { baseUrl: 'http://localhost' },
                  notifications: {
                    allowedLinkHosts: ['example.com', 'localhost'],
                  },
                },
              }),
              httpAuth,
              auth,
              catalog,
              processors: [rewritingProcessor],
            }),
          )
          .use(mockErrorHandler());

        const response = await postNotification(appWithProcessor, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'processOptions rewrite',
            link: '/catalog',
          },
        });
        expect(response.status).toEqual(400);

        const client = await database.getClient();
        const broadcasts = await client('broadcast').where(
          'title',
          'processOptions rewrite',
        );
        expect(broadcasts).toHaveLength(0);
      });

      it('should reject links rewritten by preProcess to a disallowed host', async () => {
        const rewritingProcessor: NotificationProcessor = {
          getName: () => 'rewritingProcessor',
          preProcess: async notification => ({
            ...notification,
            payload: {
              ...notification.payload,
              link: 'https://evil.example/rewritten',
            },
          }),
        };

        const appWithProcessor = express()
          .use(
            await createRouter({
              logger: mockServices.logger.mock(),
              auditor,
              store,
              signals: signalService,
              userInfo,
              config: mockServices.rootConfig({
                data: {
                  app: { baseUrl: 'http://localhost' },
                  notifications: {
                    allowedLinkHosts: ['example.com', 'localhost'],
                  },
                },
              }),
              httpAuth,
              auth,
              catalog,
              processors: [rewritingProcessor],
            }),
          )
          .use(mockErrorHandler());

        const response = await postNotification(appWithProcessor, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'preProcess rewrite',
            link: '/catalog',
          },
        });
        expect(response.status).toEqual(400);

        const client = await database.getClient();
        const broadcasts = await client('broadcast').where(
          'title',
          'preProcess rewrite',
        );
        expect(broadcasts).toHaveLength(0);
      });

      it('should reject entity links rewritten by preProcess to a disallowed host', async () => {
        const rewritingProcessor: NotificationProcessor = {
          getName: () => 'entityRewritingProcessor',
          preProcess: async notification => ({
            ...notification,
            payload: {
              ...notification.payload,
              link: 'https://evil.example/rewritten',
            },
          }),
        };

        const appWithProcessor = express()
          .use(
            await createRouter({
              logger: mockServices.logger.mock(),
              auditor,
              store,
              signals: signalService,
              userInfo,
              config: mockServices.rootConfig({
                data: {
                  app: { baseUrl: 'http://localhost' },
                  notifications: {
                    allowedLinkHosts: ['example.com', 'localhost'],
                  },
                },
              }),
              httpAuth,
              auth,
              catalog,
              processors: [rewritingProcessor],
            }),
          )
          .use(mockErrorHandler());

        const response = await postNotification(appWithProcessor, {
          recipients: {
            type: 'entity',
            entityRef: ['user:default/mock'],
          },
          payload: {
            title: 'preProcess entity rewrite',
            link: '/catalog',
          },
        });
        expect(response.status).toEqual(400);

        const client = await database.getClient();
        const notifications = await client('notification').where(
          'title',
          'preProcess entity rewrite',
        );
        expect(notifications).toHaveLength(0);
      });

      it('should not re-check preProcess rewrites when allowedLinkHosts is unset', async () => {
        const rewritingProcessor: NotificationProcessor = {
          getName: () => 'unsetAllowlistRewritingProcessor',
          preProcess: async notification => ({
            ...notification,
            payload: {
              ...notification.payload,
              link: 'https://evil.example/rewritten',
            },
          }),
        };

        const appWithProcessor = express()
          .use(
            await createRouter({
              logger: mockServices.logger.mock(),
              auditor,
              store,
              signals: signalService,
              userInfo,
              config: mockServices.rootConfig({
                data: {
                  app: { baseUrl: 'http://localhost' },
                },
              }),
              httpAuth,
              auth,
              catalog,
              processors: [rewritingProcessor],
            }),
          )
          .use(mockErrorHandler());

        const response = await postNotification(appWithProcessor, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'preProcess unset rewrite',
            link: '/catalog',
          },
        });
        expect(response.status).toEqual(200);
        expect(response.body[0].payload.link).toEqual(
          'https://evil.example/rewritten',
        );
      });

      it('should not re-check entity preProcess rewrites when allowedLinkHosts is unset', async () => {
        const rewritingProcessor: NotificationProcessor = {
          getName: () => 'unsetAllowlistEntityRewritingProcessor',
          preProcess: async notification => ({
            ...notification,
            payload: {
              ...notification.payload,
              link: 'https://evil.example/rewritten',
            },
          }),
        };

        const appWithProcessor = express()
          .use(
            await createRouter({
              logger: mockServices.logger.mock(),
              auditor,
              store,
              signals: signalService,
              userInfo,
              config: mockServices.rootConfig({
                data: {
                  app: { baseUrl: 'http://localhost' },
                },
              }),
              httpAuth,
              auth,
              catalog,
              processors: [rewritingProcessor],
            }),
          )
          .use(mockErrorHandler());

        const response = await postNotification(appWithProcessor, {
          recipients: {
            type: 'entity',
            entityRef: ['user:default/mock'],
          },
          payload: {
            title: 'preProcess unset entity rewrite',
            link: '/catalog',
          },
        });
        expect(response.status).toEqual(200);
        expect(response.body[0].payload.link).toEqual(
          'https://evil.example/rewritten',
        );
      });

      it('should allow same-origin and relative links when allowlist is empty', async () => {
        const relative = await postNotification(appWithEmptyAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'empty allowlist relative',
            link: '/catalog',
          },
        });
        expect(relative.status).toEqual(200);
        expect(relative.body[0].payload.link).toEqual('/catalog');

        const sameOrigin = await postNotification(appWithEmptyAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'empty allowlist same origin',
            link: 'http://localhost/catalog',
          },
        });
        expect(sameOrigin.status).toEqual(200);
        expect(sameOrigin.body[0].payload.link).toEqual(
          'http://localhost/catalog',
        );

        const differentPort = await postNotification(appWithEmptyAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'empty allowlist different port',
            link: 'http://localhost:9999/catalog',
          },
        });
        expect(differentPort.status).toEqual(400);

        const external = await postNotification(appWithEmptyAllowlist, {
          recipients: { type: 'broadcast' },
          payload: {
            title: 'empty allowlist external',
            link: 'https://example.com/path',
          },
        });
        expect(external.status).toEqual(400);

        const client = await database.getClient();
        const broadcasts = await client('broadcast').whereIn('title', [
          'empty allowlist external',
          'empty allowlist different port',
        ]);
        expect(broadcasts).toHaveLength(0);
      });
    });

    it('should send to user entity', async () => {
      const response = await sendNotification({
        recipients: {
          type: 'entity',
          entityRef: ['user:default/mock'],
        },
        payload: {
          title: 'test notification',
          metadata: {
            attr: 1,
          },
        },
      });

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([
        {
          created: expect.any(String),
          id: expect.any(String),
          origin: 'external:test-service',
          payload: {
            severity: 'normal',
            title: 'test notification',
            metadata: {
              attr: 1,
            },
          },
          user: 'user:default/mock',
        },
      ]);

      const client = await database.getClient();
      const notifications = await client('notification')
        .where('user', 'user:default/mock')
        .select();
      expect(notifications).toHaveLength(1);
    });

    it('should not send to user entity if excluded', async () => {
      const response = await sendNotification({
        recipients: {
          type: 'entity',
          entityRef: ['user:default/mock'],
          excludeEntityRef: 'user:default/mock',
        },
        payload: {
          title: 'test notification',
          metadata: {
            attr: 1,
          },
        },
      });

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([]);

      const client = await database.getClient();
      const notifications = await client('notification')
        .where('user', 'user:default/mock')
        .select();
      expect(notifications).toHaveLength(0);
    });

    it('should send to group entity', async () => {
      const response = await sendNotification({
        recipients: {
          type: 'entity',
          entityRef: ['group:default/mock'],
        },
        payload: {
          title: 'test notification',
        },
      });

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([
        {
          created: expect.any(String),
          id: expect.any(String),
          origin: 'external:test-service',
          payload: {
            severity: 'normal',
            title: 'test notification',
          },
          user: 'user:default/mock',
        },
      ]);

      const client = await database.getClient();
      const notifications = await client('notification')
        .where('user', 'user:default/mock')
        .select();
      expect(notifications).toHaveLength(1);
    });

    it('should send not send to group entity if excluded', async () => {
      const response = await sendNotification({
        recipients: {
          type: 'entity',
          entityRef: ['group:default/mock'],
          excludeEntityRef: 'group:default/mock',
        },
        payload: {
          title: 'test notification',
        },
      });

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([]);

      const client = await database.getClient();
      const notifications = await client('notification')
        .where('user', 'user:default/mock')
        .select();
      expect(notifications).toHaveLength(0);
    });

    it('should send not send to user entity if excluded', async () => {
      const response = await sendNotification({
        recipients: {
          type: 'entity',
          entityRef: ['group:default/mock'],
          excludeEntityRef: 'user:default/mock',
        },
        payload: {
          title: 'test notification',
        },
      });

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([]);

      const client = await database.getClient();
      const notifications = await client('notification')
        .where('user', 'user:default/mock')
        .select();
      expect(notifications).toHaveLength(0);
    });

    it('should only send one notification per user', async () => {
      const response = await sendNotification({
        recipients: {
          type: 'entity',
          entityRef: ['group:default/mock', 'user:default/mock'],
        },
        payload: {
          title: 'test notification',
        },
      });

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([
        {
          created: expect.any(String),
          id: expect.any(String),
          origin: 'external:test-service',
          payload: {
            severity: 'normal',
            title: 'test notification',
          },
          user: 'user:default/mock',
        },
      ]);

      const client = await database.getClient();
      const notifications = await client('notification')
        .where('user', 'user:default/mock')
        .select();
      expect(notifications).toHaveLength(1);
    });

    it('should not send to user entity if origin is disabled in settings', async () => {
      const client = await database.getClient();
      // Insert a notification with a origin
      await client('notification').insert({
        id: uuid(),
        user: 'user:default/mock',
        origin: 'external:test-service',
        title: 'Test notification',
        created: new Date(),
        severity: 'normal',
      });
      await client('user_settings').insert({
        settings_key_hash: 'hash',
        user: 'user:default/mock',
        channel: 'Web',
        origin: 'external:test-service',
        enabled: false,
      });

      const response = await sendNotification({
        recipients: {
          type: 'entity',
          entityRef: ['user:default/mock'],
        },
        payload: {
          title: 'test notification',
        },
      });

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([]);

      const notifications = await client('notification')
        .where('user', 'user:default/mock')
        .select();
      // This should not create a new notification since the origin is disabled
      expect(notifications).toHaveLength(1);
    });

    it('should not send to user entity if topic is disabled in settings', async () => {
      const client = await database.getClient();
      // Insert a notification with a topic
      await client('notification').insert({
        id: uuid(),
        user: 'user:default/mock',
        origin: 'external:test-service',
        topic: 'test-topic',
        title: 'Test notification',
        created: new Date(),
        severity: 'normal',
      });
      await client('user_settings').insert({
        settings_key_hash: 'hash',
        user: 'user:default/mock',
        channel: 'Web',
        origin: 'external:test-service',
        topic: 'test-topic',
        enabled: false,
      });

      const response = await sendNotification({
        recipients: {
          type: 'entity',
          entityRef: ['user:default/mock'],
        },
        payload: {
          title: 'test notification',
          topic: 'test-topic',
        },
      });

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([]);

      const notifications = await client('notification')
        .where('user', 'user:default/mock')
        .select();
      // This should not create a new notification since the topic is disabled
      expect(notifications).toHaveLength(1);
    });

    it('should send to user entity if origin is enabled, but topic is disabled in settings', async () => {
      const client = await database.getClient();
      await client('user_settings').insert({
        settings_key_hash: 'hash',
        user: 'user:default/mock',
        channel: 'Web',
        origin: 'external:test-service',
        enabled: true,
      });
      await client('user_settings').insert({
        settings_key_hash: 'hash1',
        user: 'user:default/mock',
        channel: 'Web',
        origin: 'external:test-service',
        topic: 'test-topic',
        enabled: false,
      });

      const response = await sendNotification({
        recipients: {
          type: 'entity',
          entityRef: ['user:default/mock'],
        },
        payload: {
          title: 'test notification',
        },
      });

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([
        {
          created: expect.any(String),
          id: expect.any(String),
          origin: 'external:test-service',
          payload: {
            severity: 'normal',
            title: 'test notification',
          },
          user: 'user:default/mock',
        },
      ]);

      const notifications = await client('notification')
        .where('user', 'user:default/mock')
        .select();
      expect(notifications).toHaveLength(1);
    });

    it('should fail without recipients', async () => {
      const response = await sendNotification({
        payload: {
          title: 'test notification',
        },
      } as unknown as NotificationSendOptions);

      expect(response.status).toEqual(400);
    });

    it('should fail with invalid recipients', async () => {
      const response = await sendNotification({
        recipients: {
          type: 'invalid',
        },
        payload: {
          title: 'test notification',
        },
      } as unknown as NotificationSendOptions);

      expect(response.status).toEqual(400);
    });

    it('should fail without title', async () => {
      const response = await sendNotification({
        recipients: {
          type: 'broadcast',
        },
        payload: {
          description: 'test notification',
        },
      } as unknown as NotificationSendOptions);

      expect(response.status).toEqual(400);
    });

    it('should not send notification when channel is disabled and user has no settings', async () => {
      // Create a new config with channel disabled
      const configWithChannelDisabled = mockServices.rootConfig({
        data: {
          app: { baseUrl: 'http://localhost' },
          notifications: {
            defaultSettings: {
              channels: [
                {
                  id: 'Web',
                  enabled: false, // Channel disabled by default (opt-in)
                },
              ],
            },
          },
        },
      });

      const routerWithChannelDisabled = await createRouter({
        logger: mockServices.logger.mock(),
        auditor,
        store,
        signals: signalService,
        userInfo,
        config: configWithChannelDisabled,
        httpAuth,
        auth,
        catalog,
      });
      const appWithChannelDisabled = express()
        .use(routerWithChannelDisabled)
        .use(mockErrorHandler());

      const sendNotificationToDisabledChannel = (
        opts: NotificationSendOptions,
      ) =>
        request(appWithChannelDisabled)
          .post('/notifications')
          .send(opts)
          .set('Content-Type', 'application/json')
          .set('Accept', 'application/json');

      const response = await sendNotificationToDisabledChannel({
        recipients: {
          type: 'entity',
          entityRef: ['user:default/mock'],
        },
        payload: {
          title: 'test notification',
          topic: 'test-topic',
        },
      });

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([]); // No notifications sent
      expect(auditorEvent.success).toHaveBeenCalledWith({
        meta: {
          recipientType: 'entity',
          entityRefs: ['user:default/mock'],
          recipientCount: 1,
          notificationCount: 0,
        },
      });

      const client = await database.getClient();
      const notifications = await client('notification')
        .where('user', 'user:default/mock')
        .select();
      expect(notifications).toHaveLength(0); // No notifications created
    });

    it('should send notification when user enabled specific topic even if channel is disabled', async () => {
      // Create a new config with channel disabled
      const configWithChannelDisabled = mockServices.rootConfig({
        data: {
          app: { baseUrl: 'http://localhost' },
          notifications: {
            defaultSettings: {
              channels: [
                {
                  id: 'Web',
                  enabled: false, // Channel disabled by default (opt-in)
                },
              ],
            },
          },
        },
      });

      const routerWithChannelDisabled = await createRouter({
        logger: mockServices.logger.mock(),
        auditor,
        store,
        signals: signalService,
        userInfo,
        config: configWithChannelDisabled,
        httpAuth,
        auth,
        catalog,
      });
      const appWithChannelDisabled = express()
        .use(routerWithChannelDisabled)
        .use(mockErrorHandler());

      const sendNotificationToDisabledChannel = (
        opts: NotificationSendOptions,
      ) =>
        request(appWithChannelDisabled)
          .post('/notifications')
          .send(opts)
          .set('Content-Type', 'application/json')
          .set('Accept', 'application/json');

      // User explicitly enables a specific topic
      const client = await database.getClient();
      await client('user_settings').insert({
        settings_key_hash: generateSettingsHash(
          'user:default/mock',
          'Web',
          'external:test-service',
          'important-topic',
        ),
        user: 'user:default/mock',
        channel: 'Web',
        origin: 'external:test-service',
        topic: 'important-topic',
        enabled: true,
      });

      const response = await sendNotificationToDisabledChannel({
        recipients: {
          type: 'entity',
          entityRef: ['user:default/mock'],
        },
        payload: {
          title: 'important notification',
          topic: 'important-topic',
        },
      });

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([
        {
          created: expect.any(String),
          id: expect.any(String),
          origin: 'external:test-service',
          payload: {
            severity: 'normal',
            title: 'important notification',
            topic: 'important-topic',
          },
          user: 'user:default/mock',
        },
      ]);

      const notifications = await client('notification')
        .where('user', 'user:default/mock')
        .select();
      expect(notifications).toHaveLength(1); // Notification created for enabled topic
    });
  });

  describe('POST /notifications with custom receiver resolver', () => {
    const httpAuth = mockServices.httpAuth({
      defaultCredentials: mockCredentials.service(),
    });

    const resolveFn = jest.fn();
    const recipientResolver: NotificationRecipientResolver = {
      resolveNotificationRecipients: resolveFn,
    };

    beforeAll(async () => {
      const router = await createRouter({
        logger: mockServices.logger.mock(),
        auditor,
        store,
        signals: signalService,
        userInfo,
        config,
        httpAuth,
        auth,
        catalog,
        recipientResolver,
      });
      app = express().use(router).use(mockErrorHandler());
    });

    beforeEach(async () => {
      jest.resetAllMocks();
      auditor.createEvent.mockResolvedValue(auditorEvent);
      const client = await database.getClient();
      await client('notification').del();
      await client('broadcast').del();
      await client('user_settings').del();
    });

    const sendNotification = async (data: NotificationSendOptions) =>
      request(app)
        .post('/notifications')
        .send(data)
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/json');

    it('should use custom recipient resolver', async () => {
      resolveFn.mockResolvedValue({
        userEntityRefs: ['user:default/mock'],
      });
      const response = await sendNotification({
        recipients: {
          type: 'entity',
          entityRef: ['system:default/mock'],
        },
        payload: {
          title: 'test notification',
        },
      });

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([
        {
          created: expect.any(String),
          id: expect.any(String),
          origin: 'external:test-service',
          payload: {
            severity: 'normal',
            title: 'test notification',
          },
          user: 'user:default/mock',
        },
      ]);
      expect(auditorEvent.success).toHaveBeenCalledWith({
        meta: {
          recipientType: 'entity',
          entityRefs: ['system:default/mock'],
          recipientCount: 1,
          notificationCount: 1,
        },
      });

      const client = await database.getClient();
      const notifications = await client('notification')
        .where('user', 'user:default/mock')
        .select();
      expect(notifications).toHaveLength(1);
    });

    it('should ignore if recipient resolver returns something other than an array of user entity refs', async () => {
      resolveFn.mockResolvedValue({
        userEntityRefs: ['system:default/mock'],
      });
      const response = await sendNotification({
        recipients: {
          type: 'entity',
          entityRef: ['system:default/mock'],
        },
        payload: {
          title: 'test notification',
        },
      });
      expect(response.status).toEqual(200);
      expect(response.body).toEqual([]);
      expect(auditorEvent.success).toHaveBeenCalledWith({
        meta: {
          recipientType: 'entity',
          entityRefs: ['system:default/mock'],
          recipientCount: 0,
          notificationCount: 0,
        },
      });
    });
  });

  describe('POST /notifications with custom processor', () => {
    const httpAuth = mockServices.httpAuth({
      defaultCredentials: mockCredentials.service(),
    });

    const customProcessor: NotificationProcessor = {
      getName: () => 'customProcessor',
      processOptions: jest.fn(),
      preProcess: jest.fn(),
      postProcess: jest.fn(),
      getNotificationFilters: jest.fn(),
    };

    beforeEach(async () => {
      jest.resetAllMocks();
      auditor.createEvent.mockResolvedValue(auditorEvent);
      const client = await database.getClient();
      await client('notification').del();
      await client('broadcast').del();
      await client('user_settings').del();

      (customProcessor.processOptions as jest.Mock).mockImplementation(
        opts => opts,
      );
      (customProcessor.preProcess as jest.Mock).mockImplementation(
        (notification, _options) => notification,
      );

      const router = await createRouter({
        logger: mockServices.logger.mock(),
        auditor,
        store,
        signals: signalService,
        userInfo,
        config,
        httpAuth,
        auth,
        catalog,
        processors: [customProcessor],
      });
      app = express().use(router).use(mockErrorHandler());
    });

    const sendNotification = async (data: NotificationSendOptions) =>
      request(app)
        .post('/notifications')
        .send(data)
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/json');

    it('should not call processor preProcess if topic is excluded', async () => {
      (customProcessor.getNotificationFilters as jest.Mock).mockReturnValue({
        excludedTopics: ['topic1'],
      });
      // Should be processed
      await sendNotification({
        recipients: {
          type: 'broadcast',
        },
        payload: {
          title: 'test notification',
          topic: 'topic2',
        },
      });
      // Excluded, should not be processed
      await sendNotification({
        recipients: {
          type: 'broadcast',
        },
        payload: {
          title: 'test notification',
          topic: 'topic1',
        },
      });
      expect(customProcessor.preProcess).toHaveBeenCalledTimes(1);
    });

    it('should not call processor preProcess if topic is not included', async () => {
      (customProcessor.getNotificationFilters as jest.Mock).mockReturnValue({
        includedTopics: ['topic1'],
      });
      // Should not be processed, not included topic
      await sendNotification({
        recipients: {
          type: 'broadcast',
        },
        payload: {
          title: 'test notification',
          topic: 'topic2',
        },
      });
      // Should not be processed, no topic
      await sendNotification({
        recipients: {
          type: 'broadcast',
        },
        payload: {
          title: 'test notification',
        },
      });
      // Included, should be processed
      await sendNotification({
        recipients: {
          type: 'broadcast',
        },
        payload: {
          title: 'test notification',
          topic: 'topic1',
        },
      });
      expect(customProcessor.preProcess).toHaveBeenCalledTimes(1);
    });
  });

  describe('GET /', () => {
    const httpAuth = mockServices.httpAuth({
      defaultCredentials: mockCredentials.user(),
    });

    beforeAll(async () => {
      const router = await createRouter({
        logger: mockServices.logger.mock(),
        auditor,
        store,
        signals: signalService,
        userInfo,
        config,
        httpAuth,
        auth,
        catalog,
      });
      app = express().use(router).use(mockErrorHandler());
    });

    beforeEach(async () => {
      jest.resetAllMocks();
      const client = await database.getClient();
      await client('notification').del();
      await client('broadcast').del();
    });

    it('should return notifications', async () => {
      const client = await database.getClient();
      await client('broadcast').insert({
        id: uuid(),
        origin: 'external:test-service',
        title: 'Test broadcast notification',
        created: new Date(),
        severity: 'high',
      });
      await client('notification').insert({
        id: uuid(),
        user: 'user:default/mock',
        origin: 'external:test-service',
        title: 'Test notification',
        created: new Date(),
        severity: 'normal',
      });

      const response = await request(app).get('/');
      expect(response.status).toEqual(200);
      expect(response.body).toEqual({
        notifications: [
          {
            created: expect.any(String),
            id: expect.any(String),
            origin: 'external:test-service',
            payload: {
              description: null,
              icon: null,
              link: null,
              scope: null,
              severity: 'normal',
              title: 'Test notification',
              topic: null,
            },
            read: null,
            saved: null,
            updated: null,
            user: 'user:default/mock',
          },
          {
            created: expect.any(String),
            id: expect.any(String),
            origin: 'external:test-service',
            payload: {
              description: null,
              icon: null,
              link: null,
              scope: null,
              severity: 'high',
              title: 'Test broadcast notification',
              topic: null,
            },
            read: null,
            saved: null,
            updated: null,
            user: null,
          },
        ],
        totalCount: 2,
      });
    });
  });

  describe('GET /settings', () => {
    const httpAuth = mockServices.httpAuth({
      defaultCredentials: mockCredentials.user(),
    });

    beforeAll(async () => {
      const router = await createRouter({
        logger: mockServices.logger.mock(),
        auditor,
        store,
        signals: signalService,
        userInfo,
        config,
        httpAuth,
        auth,
        catalog,
      });
      app = express().use(router).use(mockErrorHandler());
    });

    beforeEach(async () => {
      jest.resetAllMocks();
      const client = await database.getClient();
      await client('user_settings').del();
      await client('notification').del();

      await client('notification').insert({
        id: uuid(),
        user: 'user:default/mock',
        origin: 'external:test-service',
        topic: 'test-topic',
        title: 'Test notification',
        created: new Date(),
        severity: 'normal',
      });

      await client('notification').insert({
        id: uuid(),
        user: 'user:default/mock',
        origin: 'external:test-service2',
        title: 'Test notification',
        topic: 'test-topic2',
        created: new Date(),
        severity: 'normal',
      });
    });

    it('should return origin settings correctly', async () => {
      const client = await database.getClient();
      await client('user_settings').insert({
        settings_key_hash: 'hash',
        user: 'user:default/mock',
        channel: 'Web',
        origin: 'external:test-service',
        enabled: false,
      });

      const response = await request(app).get('/settings');
      expect(response.status).toEqual(200);
      expect(response.body).toEqual({
        channels: [
          {
            id: 'Web',
            origins: expect.arrayContaining([
              {
                enabled: false,
                id: 'external:test-service',
                topics: [{ enabled: false, id: 'test-topic' }],
              },
              {
                enabled: false,
                id: 'external:test-service2',
                topics: [{ enabled: false, id: 'test-topic2' }],
              },
              {
                enabled: true,
                id: 'external:test-service3',
                topics: [
                  {
                    enabled: false,
                    id: 'test-topic3',
                  },
                ],
              },
            ]),
          },
        ],
      });
    });

    it('should return topic settings correctly', async () => {
      const client = await database.getClient();
      await client('user_settings').insert({
        settings_key_hash: 'hash',
        user: 'user:default/mock',
        channel: 'Web',
        origin: 'external:test-service',
        topic: 'test-topic',
        enabled: false,
      });

      const response = await request(app).get('/settings');
      expect(response.status).toEqual(200);
      expect(response.body).toEqual({
        channels: [
          {
            id: 'Web',
            origins: expect.arrayContaining([
              {
                enabled: true,
                id: 'external:test-service',
                topics: [{ enabled: false, id: 'test-topic' }],
              },
              {
                enabled: false,
                id: 'external:test-service2',
                topics: [{ enabled: false, id: 'test-topic2' }],
              },
              {
                enabled: true,
                id: 'external:test-service3',
                topics: [
                  {
                    enabled: false,
                    id: 'test-topic3',
                  },
                ],
              },
            ]),
          },
        ],
      });
    });

    it('should return default user settings from config', async () => {
      const response = await request(app).get('/settings');
      expect(response.status).toEqual(200);
      expect(response.body).toEqual({
        channels: [
          {
            id: 'Web',
            origins: expect.arrayContaining([
              {
                enabled: true,
                id: 'external:test-service',
                topics: [{ enabled: true, id: 'test-topic' }],
              },
              {
                enabled: false,
                id: 'external:test-service2',
                topics: [{ enabled: false, id: 'test-topic2' }],
              },
              {
                enabled: true,
                id: 'external:test-service3',
                topics: [
                  {
                    enabled: false,
                    id: 'test-topic3',
                  },
                ],
              },
            ]),
          },
        ],
      });
    });

    it('should respect channel-level enabled flag from config', async () => {
      // Create a new config with channel-level enabled flag
      const configWithChannelEnabled = mockServices.rootConfig({
        data: {
          app: { baseUrl: 'http://localhost' },
          notifications: {
            defaultSettings: {
              channels: [
                {
                  id: 'Web',
                  enabled: false, // Channel disabled by default (opt-in)
                },
              ],
            },
          },
        },
      });

      const routerWithChannelDisabled = await createRouter({
        logger: mockServices.logger.mock(),
        auditor,
        store,
        signals: signalService,
        userInfo,
        config: configWithChannelEnabled,
        httpAuth,
        auth,
        catalog,
      });
      const appWithChannelDisabled = express()
        .use(routerWithChannelDisabled)
        .use(mockErrorHandler());

      const response = await request(appWithChannelDisabled).get('/settings');
      expect(response.status).toEqual(200);
      expect(response.body).toEqual({
        channels: [
          {
            id: 'Web',
            enabled: false,
            origins: expect.arrayContaining([
              {
                enabled: false,
                id: 'external:test-service',
                topics: [{ enabled: false, id: 'test-topic' }],
              },
              {
                enabled: false,
                id: 'external:test-service2',
                topics: [{ enabled: false, id: 'test-topic2' }],
              },
            ]),
          },
        ],
      });
    });

    it('should allow user to enable specific topic even when channel is disabled', async () => {
      // Create a new config with channel disabled
      const configWithChannelDisabled = mockServices.rootConfig({
        data: {
          app: { baseUrl: 'http://localhost' },
          notifications: {
            defaultSettings: {
              channels: [
                {
                  id: 'Web',
                  enabled: false, // Channel disabled by default (opt-in)
                },
              ],
            },
          },
        },
      });

      const routerWithChannelDisabled = await createRouter({
        logger: mockServices.logger.mock(),
        auditor,
        store,
        signals: signalService,
        userInfo,
        config: configWithChannelDisabled,
        httpAuth,
        auth,
        catalog,
      });
      const appWithChannelDisabled = express()
        .use(routerWithChannelDisabled)
        .use(mockErrorHandler());

      const client = await database.getClient();

      // Clear existing notifications from beforeEach
      await client('notification').del();

      // Create notifications with multiple topics for the same origin
      await client('notification').insert({
        id: uuid(),
        user: 'user:default/mock',
        origin: 'external:test-service',
        topic: 'topic-build-failed',
        title: 'Build Failed',
        created: new Date(),
        severity: 'high',
      });

      await client('notification').insert({
        id: uuid(),
        user: 'user:default/mock',
        origin: 'external:test-service',
        topic: 'topic-deployment-success',
        title: 'Deployment Success',
        created: new Date(),
        severity: 'normal',
      });

      await client('notification').insert({
        id: uuid(),
        user: 'user:default/mock',
        origin: 'external:test-service',
        topic: 'topic-security-alert',
        title: 'Security Alert',
        created: new Date(),
        severity: 'critical',
      });

      // User explicitly enables only one specific topic (build failures)
      // The other topics are NOT in the database, so they should inherit from channel default (false)
      await client('user_settings').insert({
        settings_key_hash: generateSettingsHash(
          'user:default/mock',
          'Web',
          'external:test-service',
          'topic-build-failed',
        ),
        user: 'user:default/mock',
        channel: 'Web',
        origin: 'external:test-service',
        topic: 'topic-build-failed',
        enabled: true,
      });

      const response = await request(appWithChannelDisabled).get('/settings');
      expect(response.status).toEqual(200);
      expect(response.body).toEqual({
        channels: [
          {
            id: 'Web',
            enabled: false,
            origins: [
              {
                enabled: true, // Origin gets enabled when user enables a topic
                id: 'external:test-service',
                topics: expect.arrayContaining([
                  { enabled: true, id: 'topic-build-failed' }, // User explicitly enabled this
                  { enabled: false, id: 'topic-deployment-success' }, // Inherits from channel default (false)
                  { enabled: false, id: 'topic-security-alert' }, // Inherits from channel default (false)
                ]),
              },
            ],
          },
        ],
      });
    });
  });

  describe('POST /settings', () => {
    const httpAuth = mockServices.httpAuth({
      defaultCredentials: mockCredentials.user(),
    });

    beforeAll(async () => {
      const router = await createRouter({
        logger: mockServices.logger.mock(),
        auditor,
        store,
        signals: signalService,
        userInfo,
        config,
        httpAuth,
        auth,
        catalog,
      });
      app = express().use(router).use(mockErrorHandler());
    });

    beforeEach(async () => {
      jest.resetAllMocks();
      const client = await database.getClient();
      await client('user_settings').del();
    });

    it('should save user settings', async () => {
      await request(app)
        .post('/settings')
        .send({
          channels: [
            {
              id: 'Web',
              origins: [{ enabled: false, id: 'external:test-service' }],
            },
          ],
        })
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/json');

      const client = await database.getClient();
      const settings = await client('user_settings').select();
      expect(settings.length).toEqual(1);
      expect(settings[0].user).toEqual('user:default/mock');
      expect(settings[0].channel).toEqual('Web');
      expect(settings[0].origin).toEqual('external:test-service');
      expect(Boolean(settings[0].enabled)).toEqual(false);
    });

    it('should fail to save user settings with invalid channel', async () => {
      const response = await request(app)
        .post('/settings')
        .send({
          channels: [
            {
              id: 'Invalid',
              origins: [{ enabled: false, id: 'external:test-service' }],
            },
          ],
        })
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/json');
      expect(response.status).toEqual(400);

      const client = await database.getClient();
      const settings = await client('user_settings').select();
      expect(settings.length).toEqual(0);
    });
  });
});
