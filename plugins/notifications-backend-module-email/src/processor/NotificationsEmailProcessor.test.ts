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

import { mockServices } from '@backstage/backend-test-utils';
import { NotificationsEmailProcessor } from './NotificationsEmailProcessor';
import { ConfigReader } from '@backstage/config';
import { JsonArray } from '@backstage/types';
import { createTransport } from 'nodemailer';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { Entity } from '@backstage/catalog-model';

const sendmailMock = jest.fn();
const mockTransport = {
  sendMail: sendmailMock,
};
jest.mock('nodemailer', () => ({
  ...jest.requireActual('nodemailer'),
  createTransport: jest.fn(),
}));

const DEFAULT_ENTITIES_RESPONSE = {
  items: [
    {
      kind: 'User',
      metadata: {
        name: 'mock',
        namespace: 'default',
      },
      spec: {
        profile: {
          email: 'mock@backstage.io',
        },
      },
    } as unknown as Entity,
  ],
};

const DEFAULT_SENDMAIL_CONFIG = {
  app: {
    baseUrl: 'https://example.org',
  },
  notifications: {
    processors: {
      email: {
        transportConfig: {
          transport: 'sendmail',
          path: '/usr/local/bin/sendmail',
        },
        sender: 'backstage@backstage.io',
      },
    },
  },
};

describe('NotificationsEmailProcessor', () => {
  const logger = mockServices.logger.mock();
  const auth = mockServices.auth();

  beforeEach(() => {
    jest.resetAllMocks();
  });

  const expectNoLoggedAddress = (address: string) => {
    for (const level of ['debug', 'info', 'warn', 'error'] as const) {
      for (const args of (logger[level] as jest.Mock).mock.calls) {
        expect(JSON.stringify(args)).not.toContain(address);
      }
    }
  };

  it('should create smtp transport', async () => {
    const processor = new NotificationsEmailProcessor(
      logger,
      new ConfigReader({
        app: {
          baseUrl: 'http://localhost:3000',
          externalBaseUrl: 'https://example.org',
        },
        notifications: {
          processors: {
            email: {
              transportConfig: {
                transport: 'smtp',
                hostname: 'localhost',
                port: 465,
                secure: true,
                requireTls: false,
              },
              sender: 'backstage@backstage.io',
            },
          },
        },
      }),
      catalogServiceMock(),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: 'user:default/mock',
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'entity', entityRef: 'user:default/mock' },
        payload: { title: 'notification' },
      },
    );

    expect(processor).toBeInstanceOf(NotificationsEmailProcessor);
    expect(createTransport as jest.Mock).toHaveBeenCalledWith({
      host: 'localhost',
      port: 465,
      requireTLS: false,
      secure: true,
    });
  });

  it('should create ses transport', async () => {
    const processor = new NotificationsEmailProcessor(
      logger,
      new ConfigReader({
        app: {
          baseUrl: 'http://localhost:3000',
          externalBaseUrl: 'https://example.org',
        },
        notifications: {
          processors: {
            email: {
              transportConfig: {
                transport: 'ses',
                region: 'us-west-2',
              },
              sender: 'backstage@backstage.io',
            },
          },
        },
      }),
      catalogServiceMock(),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: 'user:default/mock',
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'entity', entityRef: 'user:default/mock' },
        payload: { title: 'notification' },
      },
    );

    expect(processor).toBeInstanceOf(NotificationsEmailProcessor);
    expect(createTransport as jest.Mock).toHaveBeenCalledWith({
      SES: expect.anything(),
    });
  });

  it('should create sendmail transport', async () => {
    const processor = new NotificationsEmailProcessor(
      logger,
      new ConfigReader({
        app: {
          baseUrl: 'http://localhost:3000',
          externalBaseUrl: 'https://example.org',
        },
        notifications: {
          processors: {
            email: {
              transportConfig: {
                transport: 'sendmail',
                path: '/usr/local/bin/sendmail',
              },
              sender: 'backstage@backstage.io',
            },
          },
        },
      }),
      catalogServiceMock(),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: 'user:default/mock',
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'entity', entityRef: 'user:default/mock' },
        payload: { title: 'notification' },
      },
    );

    expect(processor).toBeInstanceOf(NotificationsEmailProcessor);
    expect(createTransport as jest.Mock).toHaveBeenCalledWith({
      sendmail: true,
      path: '/usr/local/bin/sendmail',
      newline: 'unix',
    });
  });

  it('should send user email', async () => {
    (createTransport as jest.Mock).mockReturnValue(mockTransport);
    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({ data: DEFAULT_SENDMAIL_CONFIG }),
      catalogServiceMock({ entities: [DEFAULT_ENTITIES_RESPONSE.items[0]] }),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: 'user:default/mock',
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'entity', entityRef: 'user:default/mock' },
        payload: { title: 'notification' },
      },
    );

    expect(sendmailMock).toHaveBeenCalledWith({
      from: 'backstage@backstage.io',
      html: '<p><a href="https://example.org/notifications">https://example.org/notifications</a></p>',
      replyTo: undefined,
      subject: 'notification',
      text: 'https://example.org/notifications',
      to: 'mock@backstage.io',
    });
  });

  it('should send email to all', async () => {
    (createTransport as jest.Mock).mockReturnValue(mockTransport);
    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({
        data: {
          ...DEFAULT_SENDMAIL_CONFIG,
          notifications: {
            processors: {
              email: {
                ...DEFAULT_SENDMAIL_CONFIG.notifications.processors.email,
                broadcastConfig: {
                  receiver: 'users',
                },
              },
            },
          },
        },
      }),
      catalogServiceMock({ entities: DEFAULT_ENTITIES_RESPONSE.items }),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: null,
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'broadcast' },
        payload: { title: 'notification' },
      },
    );

    expect(sendmailMock).toHaveBeenCalledWith({
      from: 'backstage@backstage.io',
      html: '<p><a href="https://example.org/notifications">https://example.org/notifications</a></p>',
      replyTo: undefined,
      subject: 'notification',
      text: 'https://example.org/notifications',
      to: 'mock@backstage.io',
    });
    expect(logger.debug).toHaveBeenCalledWith(
      'Sending notification email to 1 recipient(s) for notification 1234',
    );
    expectNoLoggedAddress('mock@backstage.io');
  });

  it('should leave the recipient out of the log when a send fails', async () => {
    (createTransport as jest.Mock).mockReturnValue(mockTransport);
    sendmailMock.mockRejectedValue(
      Object.assign(
        new Error(
          "Can't send mail - all recipients were rejected: 550 5.1.1 <mock@backstage.io>: Recipient address rejected",
        ),
        { code: 'EENVELOPE', responseCode: 550 },
      ),
    );
    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({ data: DEFAULT_SENDMAIL_CONFIG }),
      catalogServiceMock({ entities: DEFAULT_ENTITIES_RESPONSE.items }),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: 'user:default/mock',
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'entity', entityRef: 'user:default/mock' },
        payload: { title: 'notification' },
      },
    );

    expect(logger.error).toHaveBeenCalledWith(
      'Failed to send notification email for notification 1234 to user:default/mock (name: Error, code: EENVELOPE, response code: 550)',
    );
    expectNoLoggedAddress('mock@backstage.io');
  });

  it('should log a failed send whose rejection is not an error', async () => {
    (createTransport as jest.Mock).mockReturnValue(mockTransport);
    sendmailMock.mockRejectedValue(undefined);
    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({ data: DEFAULT_SENDMAIL_CONFIG }),
      catalogServiceMock({ entities: DEFAULT_ENTITIES_RESPONSE.items }),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: 'user:default/mock',
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'entity', entityRef: 'user:default/mock' },
        payload: { title: 'notification' },
      },
    );

    expect(logger.error).toHaveBeenCalledWith(
      'Failed to send notification email for notification 1234 to user:default/mock (name: unknown, code: unknown, response code: none)',
    );
  });

  it('should name the error when an SES send fails', async () => {
    (createTransport as jest.Mock).mockReturnValue(mockTransport);
    sendmailMock.mockRejectedValue(
      Object.assign(
        new Error('Email address is not verified: mock@backstage.io'),
        { name: 'MessageRejected', code: 'ESES' },
      ),
    );
    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({ data: DEFAULT_SENDMAIL_CONFIG }),
      catalogServiceMock({ entities: DEFAULT_ENTITIES_RESPONSE.items }),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: 'user:default/mock',
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'entity', entityRef: 'user:default/mock' },
        payload: { title: 'notification' },
      },
    );

    expect(logger.error).toHaveBeenCalledWith(
      'Failed to send notification email for notification 1234 to user:default/mock (name: MessageRejected, code: ESES, response code: none)',
    );
    expectNoLoggedAddress('mock@backstage.io');
  });

  it('should send email to configured addresses', async () => {
    (createTransport as jest.Mock).mockReturnValue(mockTransport);
    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({
        data: {
          ...DEFAULT_SENDMAIL_CONFIG,
          notifications: {
            processors: {
              email: {
                ...DEFAULT_SENDMAIL_CONFIG.notifications.processors.email,
                broadcastConfig: {
                  receiver: 'config',
                  receiverEmails: ['broadcast@backstage.io'] as JsonArray,
                },
              },
            },
          },
        },
      }),
      catalogServiceMock({ entities: DEFAULT_ENTITIES_RESPONSE.items }),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: null,
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'broadcast' },
        payload: { title: 'notification' },
      },
    );

    expect(sendmailMock).toHaveBeenCalledWith({
      from: 'backstage@backstage.io',
      html: '<p><a href="https://example.org/notifications">https://example.org/notifications</a></p>',
      replyTo: undefined,
      subject: 'notification',
      text: 'https://example.org/notifications',
      to: 'broadcast@backstage.io',
    });
  });

  it('should send email with relative link to given address', async () => {
    (createTransport as jest.Mock).mockReturnValue(mockTransport);
    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({
        data: DEFAULT_SENDMAIL_CONFIG,
      }),
      catalogServiceMock({ entities: DEFAULT_ENTITIES_RESPONSE.items }),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: 'user:default/mock',
        created: new Date(),
        payload: {
          title: 'notification',
          link: 'catalog/user/default/john.doe',
        },
      },
      {
        recipients: { type: 'entity', entityRef: 'user:default/mock' },
        payload: { title: 'notification' },
      },
    );

    expect(sendmailMock).toHaveBeenCalledWith({
      from: 'backstage@backstage.io',
      html: '<p><a href="https://example.org/catalog/user/default/john.doe">https://example.org/catalog/user/default/john.doe</a></p>',
      replyTo: undefined,
      subject: 'notification',
      text: 'https://example.org/catalog/user/default/john.doe',
      to: 'mock@backstage.io',
    });

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: 'user:default/mock',
        created: new Date(),
        payload: {
          title: 'notification',
          link: '/catalog/user/default/jane.doe',
        },
      },
      {
        recipients: { type: 'entity', entityRef: 'user:default/mock' },
        payload: { title: 'notification' },
      },
    );

    expect(sendmailMock).toHaveBeenCalledWith({
      from: 'backstage@backstage.io',
      html: '<p><a href="https://example.org/catalog/user/default/jane.doe">https://example.org/catalog/user/default/jane.doe</a></p>',
      replyTo: undefined,
      subject: 'notification',
      text: 'https://example.org/catalog/user/default/jane.doe',
      to: 'mock@backstage.io',
    });
  });

  it('should send email with absolute link to given address', async () => {
    (createTransport as jest.Mock).mockReturnValue(mockTransport);
    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({
        data: DEFAULT_SENDMAIL_CONFIG,
      }),
      catalogServiceMock({ entities: DEFAULT_ENTITIES_RESPONSE.items }),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: 'user:default/mock',
        created: new Date(),
        payload: {
          title: 'notification',
          link: 'https://backstage.io',
        },
      },
      {
        recipients: { type: 'entity', entityRef: 'user:default/mock' },
        payload: { title: 'notification' },
      },
    );

    expect(sendmailMock).toHaveBeenCalledWith({
      from: 'backstage@backstage.io',
      html: '<p><a href="https://backstage.io/">https://backstage.io/</a></p>',
      replyTo: undefined,
      subject: 'notification',
      text: 'https://backstage.io/',
      to: 'mock@backstage.io',
    });
  });

  it('should escape description and link in the default email HTML', async () => {
    (createTransport as jest.Mock).mockReturnValue(mockTransport);
    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({ data: DEFAULT_SENDMAIL_CONFIG }),
      catalogServiceMock({ entities: DEFAULT_ENTITIES_RESPONSE.items }),
      auth,
    );
    const description =
      'Hello <b>team</b> & "friends"\n<img src="https://evil.example/pixel.png">\r\nBye';
    const link = 'https://backstage.io/search?a=1&b=2';

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: 'user:default/mock',
        created: new Date(),
        payload: { title: 'notification', description, link },
      },
      {
        recipients: { type: 'entity', entityRef: 'user:default/mock' },
        payload: { title: 'notification' },
      },
    );

    expect(sendmailMock).toHaveBeenCalledWith({
      from: 'backstage@backstage.io',
      html:
        '<p>Hello &lt;b&gt;team&lt;/b&gt; &amp; &quot;friends&quot;' +
        '<br/>&lt;img src=&quot;https://evil.example/pixel.png&quot;&gt;' +
        '<br/>Bye' +
        '<br/><a href="https://backstage.io/search?a=1&amp;b=2">https://backstage.io/search?a=1&amp;b=2</a></p>',
      replyTo: undefined,
      subject: 'notification',
      text: `${description}\n\n${link}`,
      to: 'mock@backstage.io',
    });
  });

  it('should send email with ses config', async () => {
    const SES_SENDMAIL_CONFIG = {
      app: {
        baseUrl: 'https://example.org',
      },
      notifications: {
        processors: {
          email: {
            transportConfig: {
              transport: 'ses',
              region: 'us-west-2',
            },
            sender: 'backstage@backstage.io',
            replyTo: 'no-reply@backstage.io',
            sesConfig: {
              sourceArn:
                'arn:aws:ses:us-west-2:123456789012:identity/example.com',
              fromArn:
                'arn:aws:ses:us-west-2:123456789012:identity/example.com',
            },
          },
        },
      },
    };
    (createTransport as jest.Mock).mockReturnValue(mockTransport);
    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({ data: SES_SENDMAIL_CONFIG }),
      catalogServiceMock({ entities: [DEFAULT_ENTITIES_RESPONSE.items[0]] }),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: 'user:default/mock',
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'entity', entityRef: 'user:default/mock' },
        payload: { title: 'notification' },
      },
    );

    expect(sendmailMock).toHaveBeenCalledWith({
      from: 'backstage@backstage.io',
      html: '<p><a href="https://example.org/notifications">https://example.org/notifications</a></p>',
      replyTo: 'no-reply@backstage.io',
      subject: 'notification',
      text: 'https://example.org/notifications',
      to: 'mock@backstage.io',
      ses: {
        FromEmailAddressIdentityArn:
          'arn:aws:ses:us-west-2:123456789012:identity/example.com',
      },
    });

    expect(logger.warn).toHaveBeenCalledWith(
      'sourceArn is not supported in SESv2 and will be ignored',
    );
  });

  it('should skip invalid recipient email addresses and still send to valid ones', async () => {
    (createTransport as jest.Mock).mockReturnValue(mockTransport);

    const invalidEmails = [
      '"attacker@evil.com x"@internal.domain',
      'alice@mycompany.com,evil@x.com',
      'not-an-email',
      'has spaces@example.com',
    ];

    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({
        data: {
          ...DEFAULT_SENDMAIL_CONFIG,
          notifications: {
            processors: {
              email: {
                ...DEFAULT_SENDMAIL_CONFIG.notifications.processors.email,
                broadcastConfig: {
                  receiver: 'config',
                  receiverEmails: [
                    ...invalidEmails,
                    'valid@backstage.io',
                  ] as JsonArray,
                },
              },
            },
          },
        },
      }),
      catalogServiceMock(),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: null,
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'broadcast' },
        payload: { title: 'notification' },
      },
    );

    expect(sendmailMock).toHaveBeenCalledTimes(1);
    expect(sendmailMock).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'valid@backstage.io' }),
    );
    for (const email of invalidEmails) {
      expect(sendmailMock).not.toHaveBeenCalledWith(
        expect.objectContaining({ to: email }),
      );
    }
    expect(logger.warn).toHaveBeenCalledWith(
      `Skipped ${invalidEmails.length} invalid notification email address(es) for notification 1234`,
    );
  });

  it('should skip invalid catalog user emails when broadcasting to users', async () => {
    (createTransport as jest.Mock).mockReturnValue(mockTransport);

    const validEmail = 'valid@backstage.io';
    const quotedLocalPart = '"attacker@evil.com x"@internal.domain';
    const multiAddress = 'alice@mycompany.com,evil@x.com';

    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({
        data: {
          ...DEFAULT_SENDMAIL_CONFIG,
          notifications: {
            processors: {
              email: {
                ...DEFAULT_SENDMAIL_CONFIG.notifications.processors.email,
                broadcastConfig: {
                  receiver: 'users',
                },
              },
            },
          },
        },
      }),
      catalogServiceMock({
        entities: [
          {
            kind: 'User',
            metadata: { name: 'valid', namespace: 'default' },
            spec: { profile: { email: validEmail } },
          } as unknown as Entity,
          {
            kind: 'User',
            metadata: { name: 'quoted', namespace: 'default' },
            spec: { profile: { email: quotedLocalPart } },
          } as unknown as Entity,
          {
            kind: 'User',
            metadata: { name: 'multi', namespace: 'default' },
            spec: { profile: { email: multiAddress } },
          } as unknown as Entity,
        ],
      }),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: null,
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'broadcast' },
        payload: { title: 'notification' },
      },
    );

    expect(sendmailMock).toHaveBeenCalledTimes(1);
    expect(sendmailMock).toHaveBeenCalledWith(
      expect.objectContaining({ to: validEmail }),
    );
    expect(logger.warn).toHaveBeenCalledWith(
      'Skipped 2 invalid notification email address(es) for notification 1234',
    );
  });

  it('should apply allowedEmailDomains with allowlist-over-domain precedence', async () => {
    (createTransport as jest.Mock).mockReturnValue(mockTransport);

    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({
        data: {
          ...DEFAULT_SENDMAIL_CONFIG,
          notifications: {
            processors: {
              email: {
                ...DEFAULT_SENDMAIL_CONFIG.notifications.processors.email,
                allowedEmailDomains: ['MyCompany.com'] as JsonArray,
                allowlistEmailAddresses: [
                  'contractor@gmail.com',
                  'blocked-contractor@gmail.com',
                ] as JsonArray,
                denylistEmailAddresses: [
                  'Blocked-Contractor@Gmail.com',
                ] as JsonArray,
                broadcastConfig: {
                  receiver: 'config',
                  receiverEmails: [
                    'alice@mycompany.com',
                    'user@mail.mycompany.com',
                    'bob@evil.com',
                    'Contractor@Gmail.com',
                    'other@gmail.com',
                    'blocked-contractor@gmail.com',
                  ] as JsonArray,
                },
              },
            },
          },
        },
      }),
      catalogServiceMock(),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: null,
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'broadcast' },
        payload: { title: 'notification' },
      },
    );

    const sentTo = sendmailMock.mock.calls.map(call => call[0].to);
    expect(sentTo).toEqual(
      expect.arrayContaining(['alice@mycompany.com', 'Contractor@Gmail.com']),
    );
    expect(sentTo).toHaveLength(2);
    expect(sentTo).not.toEqual(
      expect.arrayContaining([
        'user@mail.mycompany.com',
        'bob@evil.com',
        'other@gmail.com',
        'blocked-contractor@gmail.com',
      ]),
    );
    expect(logger.info).toHaveBeenCalledWith(
      'Skipped 3 notification email address(es) outside allowedEmailDomains for notification 1234',
    );
    expect(logger.warn).toHaveBeenCalledWith(
      'Skipped 1 denylisted notification email address(es) for notification 1234',
    );
  });

  it('should keep allowlist-only closed mode when allowedEmailDomains is unset', async () => {
    (createTransport as jest.Mock).mockReturnValue(mockTransport);

    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({
        data: {
          ...DEFAULT_SENDMAIL_CONFIG,
          notifications: {
            processors: {
              email: {
                ...DEFAULT_SENDMAIL_CONFIG.notifications.processors.email,
                allowlistEmailAddresses: ['allowed@backstage.io'] as JsonArray,
                broadcastConfig: {
                  receiver: 'config',
                  receiverEmails: [
                    'allowed@backstage.io',
                    'other@backstage.io',
                  ] as JsonArray,
                },
              },
            },
          },
        },
      }),
      catalogServiceMock(),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: null,
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'broadcast' },
        payload: { title: 'notification' },
      },
    );

    expect(sendmailMock).toHaveBeenCalledTimes(1);
    expect(sendmailMock).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'allowed@backstage.io' }),
    );
  });

  it('should not filter by domain when allowedEmailDomains is unset', async () => {
    (createTransport as jest.Mock).mockReturnValue(mockTransport);

    const processor = new NotificationsEmailProcessor(
      logger,
      mockServices.rootConfig({
        data: {
          ...DEFAULT_SENDMAIL_CONFIG,
          notifications: {
            processors: {
              email: {
                ...DEFAULT_SENDMAIL_CONFIG.notifications.processors.email,
                broadcastConfig: {
                  receiver: 'config',
                  receiverEmails: [
                    'user@evil.com',
                    'user@mycompany.com',
                  ] as JsonArray,
                },
              },
            },
          },
        },
      }),
      catalogServiceMock(),
      auth,
    );

    await processor.postProcess(
      {
        origin: 'plugin',
        id: '1234',
        user: null,
        created: new Date(),
        payload: { title: 'notification' },
      },
      {
        recipients: { type: 'broadcast' },
        payload: { title: 'notification' },
      },
    );

    const sentTo = sendmailMock.mock.calls.map(call => call[0].to);
    expect(sentTo).toEqual(
      expect.arrayContaining(['user@evil.com', 'user@mycompany.com']),
    );
    expect(sentTo).toHaveLength(2);
  });
});
