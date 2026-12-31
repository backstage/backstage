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
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
  UploadPartCommand,
} from '@aws-sdk/client-s3';
import { Entity, DEFAULT_NAMESPACE } from '@backstage/catalog-model';
import { ConfigReader } from '@backstage/config';
import {
  AwsCredentialProvider,
  AwsCredentialProviderOptions,
  DefaultAwsCredentialsManager,
} from '@backstage/integration-aws-node';
import express from 'express';
import request from 'supertest';
import path from 'node:path';
import fs from 'fs-extra';
import { AwsS3Publish } from './awsS3';
import { Readable } from 'node:stream';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import { once } from 'node:events';
import {
  createMockDirectory,
  mockServices,
} from '@backstage/backend-test-utils';

jest.setTimeout(30_000);

const env = process.env;
// Create a new MockDirectory for each test to avoid Windows file locking issues
let mockDir: ReturnType<typeof createMockDirectory>;

const s3SendMock = jest.fn();

async function defaultS3SendImplementation(command: unknown) {
  if (command instanceof HeadObjectCommand) {
    if (!fs.pathExistsSync(mockDir.resolve(command.input.Key!))) {
      throw new Error('File does not exist');
    }
    return {};
  }

  if (command instanceof GetObjectCommand) {
    if (fs.pathExistsSync(mockDir.resolve(command.input.Key!))) {
      return {
        Body: Readable.from(
          fs.readFileSync(mockDir.resolve(command.input.Key!)),
        ),
      };
    }

    throw new Error(`The file ${command.input.Key} does not exist!`);
  }

  if (command instanceof HeadBucketCommand) {
    if (command.input.Bucket === 'errorBucket') {
      throw new Error('Bucket does not exist');
    }
    return {};
  }

  if (command instanceof ListObjectsV2Command) {
    if (
      command.input.Bucket === 'delete_stale_files_success' ||
      command.input.Bucket === 'delete_stale_files_error'
    ) {
      return {
        Contents: [{ Key: 'stale_file.png' }],
      };
    }
    return {};
  }

  if (command instanceof DeleteObjectCommand) {
    if (command.input.Bucket === 'delete_stale_files_error') {
      throw new Error('Message');
    }
    return {};
  }

  if (command instanceof UploadPartCommand) {
    throw new Error('UploadPartCommand is not mocked');
  }

  if (command instanceof PutObjectCommand) {
    // Body can be undefined in tests; ensure it's a valid MockDirectoryContent value
    mockDir.addContent({
      [command.input.Key!]: (command.input.Body ?? '') as any,
    });
    return {};
  }

  throw new Error(
    `No mock for ${
      (command as { constructor: { name: string } }).constructor.name
    }`,
  );
}

function mockDefaultS3Send() {
  s3SendMock.mockImplementation(defaultS3SendImplementation);
}

function mockListObjectsRetry(
  error: S3ServiceException,
  resolveValue: { Contents: [] } = { Contents: [] },
) {
  let listObjectsCallCount = 0;
  s3SendMock.mockImplementation(async command => {
    if (command instanceof ListObjectsV2Command) {
      listObjectsCallCount++;
      if (listObjectsCallCount === 1) {
        throw error;
      }
      return resolveValue;
    }

    return defaultS3SendImplementation(command);
  });
}

function getMockCredentialProvider(): Promise<AwsCredentialProvider> {
  return Promise.resolve({
    sdkCredentialProvider: async () => {
      return Promise.resolve({
        accessKeyId: 'MY_ACCESS_KEY_ID',
        secretAccessKey: 'MY_SECRET_ACCESS_KEY',
      });
    },
  });
}
const getCredProviderMock = jest.spyOn(
  DefaultAwsCredentialsManager.prototype,
  'getCredentialProvider',
);

const getEntityRootDir = (entity: Entity) => {
  const {
    kind,
    metadata: { namespace, name },
  } = entity;

  return mockDir.resolve(namespace || DEFAULT_NAMESPACE, kind, name);
};

class ErrorReadable extends Readable {
  errorMessage: string;

  constructor(errorMessage: string) {
    super();
    this.errorMessage = errorMessage;
  }

  _read() {
    this.destroy(new Error(this.errorMessage));
  }

  _destroy(error: Error | null, callback: (error?: Error | null) => void) {
    callback(error);
  }
}

const logger = mockServices.logger.mock();
const loggerInfoSpy = jest.spyOn(logger, 'info');
const loggerErrorSpy = jest.spyOn(logger, 'error');

const createPublisherFromConfig = async ({
  bucketName = 'bucketName',
  bucketRootPath = '/',
  legacyUseCaseSensitiveTripletPaths = false,
  sse,
}: {
  bucketName?: string;
  bucketRootPath?: string;
  legacyUseCaseSensitiveTripletPaths?: boolean;
  sse?: string;
} = {}) => {
  const mockConfig = new ConfigReader({
    techdocs: {
      publisher: {
        type: 'awsS3',
        awsS3: {
          accountId: '111111111111',
          bucketName,
          bucketRootPath,
          sse,
        },
      },
      legacyUseCaseSensitiveTripletPaths,
    },
    aws: {
      accounts: [
        {
          accountId: '111111111111',
          accessKeyId: 'my-access-key',
          secretAccessKey: 'my-secret-access-key',
        },
      ],
    },
  });

  return await AwsS3Publish.fromConfig(mockConfig, logger);
};

describe('AwsS3Publish', () => {
  let s3SendSpy: jest.SpyInstance;

  const entity = {
    apiVersion: '1',
    kind: 'Component',
    metadata: {
      name: 'backstage',
      namespace: 'default',
      annotations: {},
    },
  };

  const entityName = {
    kind: 'Component',
    name: 'backstage',
    namespace: 'default',
  };

  const techdocsMetadata = {
    site_name: 'backstage',
    site_description: 'site_content',
    etag: 'etag',
    build_timestamp: 612741599,
  };

  let directory: string;

  const files = {
    'index.html': '',
    '404.html': '',
    'techdocs_metadata.json': JSON.stringify(techdocsMetadata),
    assets: {
      'main.css': '',
    },
    html: {
      'unsafe.html': '<html></html>',
    },
    img: {
      'with spaces.png': 'found it',
      'unsafe.svg': '<svg></svg>',
    },
    'some folder': {
      'also with spaces.js': 'found it too',
    },
  };

  beforeEach(async () => {
    process.env = { ...env };
    process.env.AWS_REGION = 'us-west-2';

    jest.resetAllMocks();
    getCredProviderMock.mockImplementation((_?: AwsCredentialProviderOptions) =>
      getMockCredentialProvider(),
    );

    // Create a fresh mockdirectory for each test to avoid windows file locking
    mockDir = createMockDirectory();
    // Calculate directory path with the new mockDir instance
    directory = getEntityRootDir(entity);

    // Set up the test files
    mockDir.setContent({
      [directory]: files,
    });

    s3SendSpy = jest
      .spyOn(S3Client.prototype, 'send')
      .mockImplementation(s3SendMock);
    mockDefaultS3Send();
  });

  afterEach(() => {
    s3SendSpy?.mockRestore();
    s3SendMock.mockReset();
    process.env = env;
  });

  describe('buildCredentials', () => {
    it('should retrieve credentials for a specific account ID', async () => {
      await createPublisherFromConfig();
      expect(getCredProviderMock).toHaveBeenCalledWith({
        accountId: '111111111111',
      });
      expect(getCredProviderMock).toHaveBeenCalledTimes(1);
    });

    it('should retrieve default credentials when no config is present', async () => {
      const mockConfig = new ConfigReader({
        techdocs: {
          publisher: {
            type: 'awsS3',
            awsS3: {
              bucketName: 'bucketName',
            },
          },
        },
      });

      await AwsS3Publish.fromConfig(mockConfig, logger);
      expect(getCredProviderMock).toHaveBeenCalledWith();
      expect(getCredProviderMock).toHaveBeenCalledTimes(1);
    });

    it('should use aws.accounts over integrations.awsS3 if both are provided', async () => {
      await jest.isolateModulesAsync(async () => {
        jest.doMock('@aws-sdk/client-s3', () => ({
          ...jest.requireActual('@aws-sdk/client-s3'),
          S3Client: jest.fn(),
        }));

        const { S3Client: MockS3Client } = require('@aws-sdk/client-s3');
        const { AwsS3Publish: IsolatedAwsS3Publish } = require('./awsS3');
        const mockConfig = new ConfigReader({
          techdocs: {
            publisher: {
              type: 'awsS3',
              awsS3: {
                accountId: '111111111111',
                bucketName: 'bucketName',
                bucketRootPath: '/',
              },
            },
          },
          integrations: {
            awsS3: [
              {
                accessKeyId: 'access-key-from-integrations',
                secretAccessKey: 'secret-access-key-from-integrations',
              },
            ],
          },
          aws: {
            accounts: [
              {
                accountId: '111111111111',
                accessKeyId: 'access-key-from-aws',
                secretAccessKey: 'secret-access-key-from-aws',
              },
            ],
          },
        });

        await IsolatedAwsS3Publish.fromConfig(mockConfig, logger);
        expect(getCredProviderMock).toHaveBeenCalledTimes(0);
        expect(MockS3Client).toHaveBeenCalledTimes(1);
        await expect(
          MockS3Client.mock.calls[0][0]!.credentialDefaultProvider!(
            undefined!,
          )(),
        ).resolves.toEqual({
          accessKeyId: 'access-key-from-aws',
          secretAccessKey: 'secret-access-key-from-aws',
        });
      });
    });

    it('should use awsS3.credentials if they are provided', async () => {
      await jest.isolateModulesAsync(async () => {
        jest.doMock('@aws-sdk/client-s3', () => ({
          ...jest.requireActual('@aws-sdk/client-s3'),
          S3Client: jest.fn(),
        }));

        const { S3Client: MockS3Client } = require('@aws-sdk/client-s3');
        const { AwsS3Publish: IsolatedAwsS3Publish } = require('./awsS3');
        const mockConfig = new ConfigReader({
          techdocs: {
            publisher: {
              type: 'awsS3',
              awsS3: {
                credentials: {
                  accessKeyId: 'accessKeyId',
                  secretAccessKey: 'secretAccessKey',
                },
                bucketName: 'bucketName',
                bucketRootPath: '/',
              },
            },
          },
          integrations: {
            awsS3: [
              {
                accessKeyId: 'access-key-from-integrations',
                secretAccessKey: 'secret-access-key-from-integrations',
              },
            ],
          },
        });

        await IsolatedAwsS3Publish.fromConfig(mockConfig, logger);
        expect(getCredProviderMock).toHaveBeenCalledTimes(0);
        expect(MockS3Client).toHaveBeenCalledTimes(1);
        await expect(
          MockS3Client.mock.calls[0][0]!.credentialDefaultProvider!(
            undefined!,
          )(),
        ).resolves.toEqual({
          accessKeyId: 'accessKeyId',
          secretAccessKey: 'secretAccessKey',
        });
      });
    });

    it('should use credentials from integrations if awsS3.credentials is not provided', async () => {
      await jest.isolateModulesAsync(async () => {
        jest.doMock('@aws-sdk/client-s3', () => ({
          ...jest.requireActual('@aws-sdk/client-s3'),
          S3Client: jest.fn(),
        }));

        const { S3Client: MockS3Client } = require('@aws-sdk/client-s3');
        const { AwsS3Publish: IsolatedAwsS3Publish } = require('./awsS3');

        const mockConfig = new ConfigReader({
          techdocs: {
            publisher: {
              type: 'awsS3',
              awsS3: {
                credentials: {},
                bucketName: 'bucketName',
                bucketRootPath: '/',
              },
            },
          },
          integrations: {
            awsS3: [
              {
                accessKeyId: 'access-key-from-integrations',
                secretAccessKey: 'secret-access-key-from-integrations',
              },
            ],
          },
        });

        await IsolatedAwsS3Publish.fromConfig(mockConfig, logger);
        expect(getCredProviderMock).toHaveBeenCalledTimes(0);
        expect(MockS3Client).toHaveBeenCalledTimes(1);
        await expect(
          MockS3Client.mock.calls[0][0]!.credentialDefaultProvider!(
            undefined!,
          )(),
        ).resolves.toEqual({
          accessKeyId: 'access-key-from-integrations',
          secretAccessKey: 'secret-access-key-from-integrations',
        });
      });
    });

    it('should retrieve default credentials if multiple integrations are present', async () => {
      const mockConfig = new ConfigReader({
        techdocs: {
          publisher: {
            type: 'awsS3',
            awsS3: {
              credentials: {},
              bucketName: 'bucketName',
              bucketRootPath: '/',
            },
          },
        },
        integrations: {
          awsS3: [
            {
              accessKeyId: 'access-key-from-integrations',
              secretAccessKey: 'secret-access-key-from-integrations',
            },
            {
              accessKeyId: 'access-key-from-integrations-2',
              secretAccessKey: 'secret-access-key-from-integrations-2',
            },
          ],
        },
      });

      await AwsS3Publish.fromConfig(mockConfig, logger);
      expect(getCredProviderMock).toHaveBeenCalledTimes(1);
    });

    it('should retrieve the target integration if multiple integrations are provided and credentials are not provided', async () => {
      await jest.isolateModulesAsync(async () => {
        jest.doMock('@aws-sdk/client-s3', () => ({
          ...jest.requireActual('@aws-sdk/client-s3'),
          S3Client: jest.fn(),
        }));

        const { S3Client: MockS3Client } = require('@aws-sdk/client-s3');
        const { AwsS3Publish: IsolatedAwsS3Publish } = require('./awsS3');

        const mockConfig = new ConfigReader({
          techdocs: {
            publisher: {
              type: 'awsS3',
              awsS3: {
                credentials: {
                  accessKeyId: 'access-key-from-integrations-2',
                },
                bucketName: 'bucketName',
                bucketRootPath: '/',
              },
            },
          },
          integrations: {
            awsS3: [
              {
                accessKeyId: 'access-key-from-integrations',
                secretAccessKey: 'secret-access-key-from-integrations',
              },
              {
                accessKeyId: 'access-key-from-integrations-2',
                secretAccessKey: 'secret-access-key-from-integrations-2',
              },
            ],
          },
        });

        await IsolatedAwsS3Publish.fromConfig(mockConfig, logger);
        expect(getCredProviderMock).toHaveBeenCalledTimes(0);
        expect(MockS3Client).toHaveBeenCalledTimes(1);
        await expect(
          MockS3Client.mock.calls[0][0]!.credentialDefaultProvider!(
            undefined!,
          )(),
        ).resolves.toEqual({
          accessKeyId: 'access-key-from-integrations-2',
          secretAccessKey: 'secret-access-key-from-integrations-2',
        });
      });
    });
  });

  describe('retry mechanism', () => {
    it('should retry with custom retry strategy', async () => {
      const publisher = await createPublisherFromConfig();
      const customRetryStrategy = jest.fn(error => {
        return error.name === 'NetworkingError';
      });

      mockListObjectsRetry(
        new S3ServiceException({
          name: 'NetworkingError',
          $fault: 'client',
          $metadata: {},
        }),
      );

      await (publisher as AwsS3Publish).retryOperation(
        async () => {
          const command = new ListObjectsV2Command({ Bucket: 'bucketName' });
          return (publisher as AwsS3Publish).storageClient.send(command);
        },
        'TestOperation',
        3,
        customRetryStrategy,
      );

      expect(customRetryStrategy).toHaveBeenCalled();
    });

    it('should use default retry strategy when no custom strategy provided', async () => {
      const publisher = await createPublisherFromConfig();
      mockListObjectsRetry(
        new S3ServiceException({
          name: 'RequestTimeout',
          $fault: 'client',
          $metadata: {},
        }),
      );

      await (publisher as AwsS3Publish).retryOperation(
        async () => {
          const command = new ListObjectsV2Command({ Bucket: 'bucketName' });
          return (publisher as AwsS3Publish).storageClient.send(command);
        },
        'TestOperation',
        3,
      );

      expect(s3SendMock).toHaveBeenCalledTimes(2);
    });

    it('should retry on server errors (5xx)', async () => {
      const publisher = await createPublisherFromConfig();
      mockListObjectsRetry(
        new S3ServiceException({
          name: 'InternalError',
          $fault: 'server',
          $metadata: { httpStatusCode: 500 },
        }),
      );

      await (publisher as AwsS3Publish).retryOperation(
        async () => {
          const command = new ListObjectsV2Command({ Bucket: 'bucketName' });
          return (publisher as AwsS3Publish).storageClient.send(command);
        },
        'TestOperation',
        3,
      );

      expect(s3SendMock).toHaveBeenCalledTimes(2);
    });

    it('should retry on specific 4xx errors that are transient', async () => {
      const publisher = await createPublisherFromConfig();
      mockListObjectsRetry(
        new S3ServiceException({
          name: 'RequestTimeout',
          $fault: 'client',
          $metadata: { httpStatusCode: 408 },
        }),
      );

      await (publisher as AwsS3Publish).retryOperation(
        async () => {
          const command = new ListObjectsV2Command({ Bucket: 'bucketName' });
          return (publisher as AwsS3Publish).storageClient.send(command);
        },
        'TestOperation',
        3,
      );

      expect(s3SendMock).toHaveBeenCalledTimes(2);
    });

    it('should use exact error code matching for transient errors', async () => {
      const publisher = await createPublisherFromConfig();
      // Test that ConnectionError (exact match) is retried, but ConnectionErrorSomething (substring) is not
      mockListObjectsRetry(
        new S3ServiceException({
          name: 'ConnectionError',
          $fault: 'client',
          $metadata: {},
        }),
      );

      await (publisher as AwsS3Publish).retryOperation(
        async () => {
          const command = new ListObjectsV2Command({ Bucket: 'bucketName' });
          return (publisher as AwsS3Publish).storageClient.send(command);
        },
        'TestOperation',
        3,
      );

      expect(s3SendMock).toHaveBeenCalledTimes(2);
    });

    it('should apply exponential backoff with correct calculation', async () => {
      const publisher = await createPublisherFromConfig();
      const startTime = Date.now();

      mockListObjectsRetry(
        new S3ServiceException({
          name: 'SlowDown',
          $fault: 'server',
          $metadata: {},
        }),
      );

      await (publisher as AwsS3Publish).retryOperation(
        async () => {
          const command = new ListObjectsV2Command({ Bucket: 'bucketName' });
          return (publisher as AwsS3Publish).storageClient.send(command);
        },
        'TestOperation',
        3,
      );

      const elapsedTime = Date.now() - startTime;
      // First attempt fails, then backoff with baseDelay * 2^(attempt-1) = 1000 * 2^0 = 1000ms minimum
      // Adding jitter (0-1000ms), so we expect at least 1000ms total
      expect(elapsedTime).toBeGreaterThanOrEqual(900);
    });
  });

  describe('getReadiness', () => {
    it('should validate correct config', async () => {
      const publisher = await createPublisherFromConfig();
      expect(await publisher.getReadiness()).toEqual({
        isAvailable: true,
      });
    });

    it('should reject incorrect config', async () => {
      const publisher = await createPublisherFromConfig({
        bucketName: 'errorBucket',
      });
      expect(await publisher.getReadiness()).toEqual({
        isAvailable: false,
      });
    });
  });

  describe('publish', () => {
    it('should publish a directory', async () => {
      const publisher = await createPublisherFromConfig();
      expect(await publisher.publish({ entity, directory })).toMatchObject({
        objects: expect.arrayContaining([
          'default/component/backstage/404.html',
          `default/component/backstage/index.html`,
          `default/component/backstage/assets/main.css`,
        ]),
      });
    });

    it('should reject output with a symlink pointing outside of it', async () => {
      const publisher = await createPublisherFromConfig();
      const leaked = path.join(directory, 'leaked.txt');
      await fs.symlink('/etc/hosts', leaked);
      try {
        await expect(
          publisher.publish({ entity, directory: directory }),
        ).rejects.toThrow('points outside the output directory');
      } finally {
        await fs.unlink(leaked);
      }
    });

    it('should publish a directory as well when legacy casing is used', async () => {
      const publisher = await createPublisherFromConfig({
        legacyUseCaseSensitiveTripletPaths: true,
      });
      expect(await publisher.publish({ entity, directory })).toMatchObject({
        objects: expect.arrayContaining([
          'default/Component/backstage/404.html',
          `default/Component/backstage/index.html`,
          `default/Component/backstage/assets/main.css`,
        ]),
      });
    });

    it('should publish a directory when root path is specified', async () => {
      const publisher = await createPublisherFromConfig({
        bucketRootPath: 'backstage-data/techdocs',
      });
      expect(await publisher.publish({ entity, directory })).toMatchObject({
        objects: expect.arrayContaining([
          'backstage-data/techdocs/default/component/backstage/404.html',
          `backstage-data/techdocs/default/component/backstage/index.html`,
          `backstage-data/techdocs/default/component/backstage/assets/main.css`,
        ]),
      });
    });

    it('should publish a directory when root path is specified and legacy casing is used', async () => {
      const publisher = await createPublisherFromConfig({
        bucketRootPath: 'backstage-data/techdocs',
        legacyUseCaseSensitiveTripletPaths: true,
      });
      expect(await publisher.publish({ entity, directory })).toMatchObject({
        objects: expect.arrayContaining([
          'backstage-data/techdocs/default/Component/backstage/404.html',
          `backstage-data/techdocs/default/Component/backstage/index.html`,
          `backstage-data/techdocs/default/Component/backstage/assets/main.css`,
        ]),
      });
    });

    it('should publish a directory when sse is specified', async () => {
      const publisher = await createPublisherFromConfig({
        sse: 'aws:kms',
      });
      expect(await publisher.publish({ entity, directory })).toMatchObject({
        objects: expect.arrayContaining([
          'default/component/backstage/404.html',
          'default/component/backstage/index.html',
          'default/component/backstage/assets/main.css',
        ]),
      });
    });

    it('should fail to publish a directory', async () => {
      const wrongPathToGeneratedDirectory = mockDir.resolve(
        'wrong',
        'path',
        'to',
        'generatedDirectory',
      );

      const publisher = await createPublisherFromConfig();

      const fails = publisher.publish({
        entity,
        directory: wrongPathToGeneratedDirectory,
      });

      await expect(fails).rejects.toThrow(
        `Unable to upload file(s) to AWS S3. Error: Failed to read template directory: ENOENT: no such file or directory, scandir '${wrongPathToGeneratedDirectory}'`,
      );

      await expect(fails).rejects.toMatchObject({
        message: expect.stringContaining(wrongPathToGeneratedDirectory),
      });
    });

    it('should delete stale files after upload', async () => {
      const bucketName = 'delete_stale_files_success';
      const publisher = await createPublisherFromConfig({
        bucketName: bucketName,
      });
      await publisher.publish({ entity, directory });
      expect(loggerInfoSpy).toHaveBeenCalledWith(
        `Successfully deleted stale files for Entity ${entity.metadata.name}. Total number of files: 1`,
      );
    });

    it('should paginate when finding stale files to delete', async () => {
      let listObjectsCallCount = 0;
      s3SendMock.mockImplementation(async command => {
        if (command instanceof ListObjectsV2Command) {
          listObjectsCallCount++;
          if (listObjectsCallCount === 1) {
            return {
              Contents: [{ Key: 'default/component/backstage/index.html' }],
              NextContinuationToken: 'next-page',
            };
          }
          return {
            Contents: [{ Key: 'default/component/backstage/stale-file.png' }],
          };
        }

        return defaultS3SendImplementation(command);
      });

      const publisher = await createPublisherFromConfig();
      await publisher.publish({ entity, directory });

      const listObjectsCalls = s3SendMock.mock.calls.filter(
        ([command]) => command instanceof ListObjectsV2Command,
      );
      expect(listObjectsCalls).toHaveLength(2);
      expect(listObjectsCalls[1][0].input).toEqual({
        Bucket: 'bucketName',
        ContinuationToken: 'next-page',
        Prefix: 'default/component/backstage/',
      });
      const deleteObjectCalls = s3SendMock.mock.calls.filter(
        ([command]) => command instanceof DeleteObjectCommand,
      );
      expect(deleteObjectCalls[0][0].input).toEqual({
        Bucket: 'bucketName',
        Key: 'default/component/backstage/stale-file.png',
      });
    });

    it('should log error when the stale files deletion fails', async () => {
      const bucketName = 'delete_stale_files_error';
      const publisher = await createPublisherFromConfig({
        bucketName: bucketName,
      });
      await publisher.publish({ entity, directory });
      expect(loggerErrorSpy).toHaveBeenLastCalledWith(
        'Unable to delete file(s) from AWS S3. Error: Message',
      );
    });
  });

  describe('hasDocsBeenGenerated', () => {
    it('should return true if docs has been generated', async () => {
      const publisher = await createPublisherFromConfig();
      await publisher.publish({ entity, directory });
      expect(await publisher.hasDocsBeenGenerated(entity)).toBe(true);
    });

    it('should return true if docs has been generated even if the legacy case is enabled', async () => {
      const publisher = await createPublisherFromConfig({
        legacyUseCaseSensitiveTripletPaths: true,
      });
      await publisher.publish({ entity, directory });
      expect(await publisher.hasDocsBeenGenerated(entity)).toBe(true);
    });

    it('should return true if docs has been generated if root path is specified', async () => {
      const publisher = await createPublisherFromConfig({
        bucketRootPath: 'backstage-data/techdocs',
      });
      await publisher.publish({ entity, directory });
      expect(await publisher.hasDocsBeenGenerated(entity)).toBe(true);
    });

    it('should return true if docs has been generated if root path is specified and legacy casing is used', async () => {
      const publisher = await createPublisherFromConfig({
        bucketRootPath: 'backstage-data/techdocs',
        legacyUseCaseSensitiveTripletPaths: true,
      });
      await publisher.publish({ entity, directory });
      expect(await publisher.hasDocsBeenGenerated(entity)).toBe(true);
    });

    it('should return false if docs has not been generated', async () => {
      const publisher = await createPublisherFromConfig();
      expect(
        await publisher.hasDocsBeenGenerated({
          kind: 'entity',
          metadata: {
            namespace: 'invalid',
            name: 'triplet',
          },
        } as Entity),
      ).toBe(false);
    });
  });

  describe('fetchTechDocsMetadata', () => {
    it('should return tech docs metadata', async () => {
      const publisher = await createPublisherFromConfig();
      await publisher.publish({ entity, directory });
      expect(await publisher.fetchTechDocsMetadata(entityName)).toStrictEqual(
        techdocsMetadata,
      );
    });

    it('should return tech docs metadata even if the legacy case is enabled', async () => {
      const publisher = await createPublisherFromConfig({
        legacyUseCaseSensitiveTripletPaths: true,
      });
      await publisher.publish({ entity, directory });
      expect(await publisher.fetchTechDocsMetadata(entityName)).toStrictEqual(
        techdocsMetadata,
      );
    });

    it('should return tech docs metadata even if root path is specified', async () => {
      const publisher = await createPublisherFromConfig({
        bucketRootPath: 'backstage-data/techdocs',
      });
      await publisher.publish({ entity, directory });
      expect(await publisher.fetchTechDocsMetadata(entityName)).toStrictEqual(
        techdocsMetadata,
      );
    });

    it('should return tech docs metadata if root path is specified and legacy casing is used', async () => {
      const publisher = await createPublisherFromConfig({
        bucketRootPath: 'backstage-data/techdocs',
        legacyUseCaseSensitiveTripletPaths: true,
      });
      await publisher.publish({ entity, directory });
      expect(await publisher.fetchTechDocsMetadata(entityName)).toStrictEqual(
        techdocsMetadata,
      );
    });

    it('should return tech docs metadata when json encoded with single quotes', async () => {
      const techdocsMetadataPath = path.join(
        directory,
        'techdocs_metadata.json',
      );
      const techdocsMetadataContent = files['techdocs_metadata.json'];

      fs.writeFileSync(
        techdocsMetadataPath,
        techdocsMetadataContent.replace(/"/g, "'"),
      );

      const publisher = await createPublisherFromConfig();
      await publisher.publish({ entity, directory });

      expect(await publisher.fetchTechDocsMetadata(entityName)).toStrictEqual(
        techdocsMetadata,
      );

      fs.writeFileSync(techdocsMetadataPath, techdocsMetadataContent);
    });

    it('should return an error if the techdocs_metadata.json file is not present', async () => {
      const publisher = await createPublisherFromConfig();

      const invalidEntityName = {
        namespace: 'invalid',
        kind: 'triplet',
        name: 'path',
      };

      const fails = publisher.fetchTechDocsMetadata(invalidEntityName);

      await expect(fails).rejects.toMatchObject({
        message: expect.stringContaining(
          'The file invalid/triplet/path/techdocs_metadata.json does not exist',
        ),
      });
    });

    it('should return an error if the techdocs_metadata.json file cannot be read from stream', async () => {
      s3SendMock.mockImplementation(async command => {
        if (command instanceof GetObjectCommand) {
          return {
            Body: new ErrorReadable('No stream!'),
          };
        }
        return defaultS3SendImplementation(command);
      });

      const publisher = await createPublisherFromConfig();

      const invalidEntityName = {
        namespace: 'invalid',
        kind: 'triplet',
        name: 'path',
      };

      const fails = publisher.fetchTechDocsMetadata(invalidEntityName);

      await expect(fails).rejects.toMatchObject({
        message: expect.stringMatching(
          'TechDocs metadata fetch failed; caused by Error: Unable to read stream; caused by Error: No stream!',
        ),
      });
    });
  });

  describe('docsRouter', () => {
    const entityTripletPath = `${entity.metadata.namespace}/${entity.kind}/${entity.metadata.name}`;

    let app: express.Express;

    beforeEach(async () => {
      const publisher = await createPublisherFromConfig();
      await publisher.publish({ entity, directory });
      app = express().use(publisher.docsRouter());
    });

    it('should pass expected object path to bucket', async () => {
      // Ensures leading slash is trimmed and encoded path is decoded.
      const pngResponse = await request(app).get(
        `/${entityTripletPath}/img/with%20spaces.png`,
      );
      expect(Buffer.from(pngResponse.body).toString('utf8')).toEqual(
        'found it',
      );
      const jsResponse = await request(app).get(
        `/${entityTripletPath}/some%20folder/also%20with%20spaces.js`,
      );
      expect(jsResponse.text).toEqual('found it too');
    });

    it('should pass expected object path to bucket even if the legacy case is enabled', async () => {
      const publisher = await createPublisherFromConfig({
        legacyUseCaseSensitiveTripletPaths: true,
      });
      await publisher.publish({ entity, directory });
      app = express().use(publisher.docsRouter());
      // Ensures leading slash is trimmed and encoded path is decoded.
      const pngResponse = await request(app).get(
        `/${entityTripletPath}/img/with%20spaces.png`,
      );
      expect(Buffer.from(pngResponse.body).toString('utf8')).toEqual(
        'found it',
      );
      const jsResponse = await request(app).get(
        `/${entityTripletPath}/some%20folder/also%20with%20spaces.js`,
      );
      expect(jsResponse.text).toEqual('found it too');
    });

    it('should pass expected object path to bucket if root path is specified', async () => {
      const rootPath = 'backstage-data/techdocs';
      const publisher = await createPublisherFromConfig({
        bucketRootPath: rootPath,
      });
      await publisher.publish({ entity, directory });
      app = express().use(publisher.docsRouter());

      const pngResponse = await request(app).get(
        `/${entityTripletPath}/img/with%20spaces.png`,
      );
      expect(Buffer.from(pngResponse.body).toString('utf8')).toEqual(
        'found it',
      );
      const jsResponse = await request(app).get(
        `/${entityTripletPath}/some%20folder/also%20with%20spaces.js`,
      );
      expect(jsResponse.text).toEqual('found it too');
    });

    it('should pass expected object path to bucket if root path is specified and legacy case is enabled', async () => {
      const rootPath = 'backstage-data/techdocs';
      const publisher = await createPublisherFromConfig({
        bucketRootPath: rootPath,
        legacyUseCaseSensitiveTripletPaths: true,
      });
      await publisher.publish({ entity, directory });
      app = express().use(publisher.docsRouter());

      const pngResponse = await request(app).get(
        `/${entityTripletPath}/img/with%20spaces.png`,
      );
      expect(Buffer.from(pngResponse.body).toString('utf8')).toEqual(
        'found it',
      );
      const jsResponse = await request(app).get(
        `/${entityTripletPath}/some%20folder/also%20with%20spaces.js`,
      );
      expect(jsResponse.text).toEqual('found it too');
    });

    it('should pass text/plain content-type for html', async () => {
      const htmlResponse = await request(app).get(
        `/${entityTripletPath}/html/unsafe.html`,
      );
      expect(htmlResponse.text).toEqual('<html></html>');
      expect(htmlResponse.header).toMatchObject({
        'content-type': 'text/plain; charset=utf-8',
      });

      const svgResponse = await request(app).get(
        `/${entityTripletPath}/img/unsafe.svg`,
      );
      expect(svgResponse.text).toEqual('<svg></svg>');
      expect(svgResponse.header).toMatchObject({
        'content-type': 'text/plain; charset=utf-8',
      });
    });

    it('should return 404 if file is not found', async () => {
      const response = await request(app).get(
        `/${entityTripletPath}/not-found.html`,
      );
      expect(response.status).toBe(404);

      expect(Buffer.from(response.text).toString('utf8')).toEqual(
        'File Not Found',
      );
    });

    it('should return 404 if file cannot be read from stream', async () => {
      s3SendMock.mockImplementation(async command => {
        if (command instanceof GetObjectCommand) {
          return {
            Body: new ErrorReadable('No stream!'),
          };
        }
        return defaultS3SendImplementation(command);
      });

      const response = await request(app).get(
        `/${entityTripletPath}/not-found.html`,
      );
      expect(response.status).toBe(404);

      expect(Buffer.from(response.text).toString('utf8')).toEqual(
        'File Not Found',
      );
    });

    it('should release the S3 object stream if the client disconnects early', async () => {
      // Simulates an object that is still being downloaded from S3
      const body = new Readable({ read() {} });
      body.push('partial content');
      s3SendMock.mockImplementation(async command => {
        if (command instanceof GetObjectCommand) {
          return { Body: body };
        }
        return defaultS3SendImplementation(command);
      });

      const server = app.listen(0);
      try {
        const { port } = server.address() as AddressInfo;
        await new Promise<void>(resolve => {
          const req = http.get(
            `http://localhost:${port}/${entityTripletPath}/index.html`,
            res => {
              res.once('data', () => {
                req.destroy();
                resolve();
              });
            },
          );
          req.on('error', () => {});
        });

        await once(body, 'close');
        expect(body.destroyed).toBe(true);
      } finally {
        await once(server.close(), 'close');
      }
    });
  });
});
