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

import { Entity, DEFAULT_NAMESPACE } from '@backstage/catalog-model';
import { ConfigReader } from '@backstage/config';
import express from 'express';
import request from 'supertest';
import path from 'node:path';
import fs from 'fs-extra';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import { once } from 'node:events';
import { Readable } from 'node:stream';
import { AzureBlobStoragePublish } from './azureBlobStorage';
import {
  BlobUploadCommonResponse,
  ContainerGetPropertiesResponse,
} from '@azure/storage-blob';
import {
  createMockDirectory,
  mockServices,
} from '@backstage/backend-test-utils';

const mockDir = createMockDirectory();

jest.mock('@azure/identity', () => ({
  __esModule: true,
  DefaultAzureCredential: class {},
}));

jest.mock('@azure/storage-blob', () => {
  class BlockBlobClient {
    private readonly blobName: string;

    constructor(blobName: string) {
      this.blobName = blobName;
    }

    uploadFile(source: string): Promise<BlobUploadCommonResponse> {
      mockDir.addContent({
        [this.blobName]: fs.readFileSync(source, 'utf8'),
      });
      return Promise.resolve({
        _response: {
          request: {
            url: `https://example.blob.core.windows.net`,
          } as any,
          status: 200,
          headers: {} as any,
        },
      });
    }

    exists() {
      return fs.pathExistsSync(mockDir.resolve(this.blobName));
    }

    download() {
      if (!fs.pathExistsSync(mockDir.resolve(this.blobName))) {
        return Promise.reject(
          new Error(`The file ${this.blobName} does not exist!`),
        );
      }
      return Promise.resolve({
        readableStreamBody: fs.createReadStream(mockDir.resolve(this.blobName)),
      });
    }
  }

  class BlockBlobClientFailUpload extends BlockBlobClient {
    uploadFile(): Promise<BlobUploadCommonResponse> {
      return Promise.resolve({
        _response: {
          request: {
            url: `https://example.blob.core.windows.net`,
          } as any,
          status: 500,
          headers: {} as any,
        },
      });
    }
  }

  class ContainerClientIterator {
    private containerName: string;

    constructor(containerName: string) {
      this.containerName = containerName;
    }

    async next() {
      if (
        this.containerName === 'delete_stale_files_success' ||
        this.containerName === 'delete_stale_files_error'
      ) {
        return {
          value: {
            segment: {
              blobItems: [{ name: `stale_file.png` }],
            },
          },
        };
      }
      return {
        value: {
          segment: {
            blobItems: [],
          },
        },
      };
    }
  }

  class ContainerClient {
    private readonly containerName: string;

    constructor(containerName: string) {
      this.containerName = containerName;
    }

    getProperties(): Promise<ContainerGetPropertiesResponse> {
      return Promise.resolve({
        _response: {
          request: {
            url: `https://example.blob.core.windows.net`,
          } as any,
          status: 200,
          headers: {} as any,
          parsedHeaders: {},
        },
      });
    }

    getBlockBlobClient(blobName: string) {
      return new BlockBlobClient(blobName);
    }

    listBlobsFlat() {
      return {
        byPage: () => {
          return new ContainerClientIterator(this.containerName);
        },
      };
    }

    deleteBlob() {
      if (this.containerName === 'delete_stale_files_error') {
        throw new Error('Message');
      }
    }
  }

  class ContainerClientFailGetProperties extends ContainerClient {
    getProperties(): Promise<ContainerGetPropertiesResponse> {
      return Promise.resolve({
        _response: {
          request: {
            url: `https://example.blob.core.windows.net`,
          } as any,
          status: 404,
          headers: {} as any,
          parsedHeaders: {},
        },
      });
    }
  }

  class ContainerClientFailUpload extends ContainerClient {
    getBlockBlobClient(blobName: string) {
      return new BlockBlobClientFailUpload(blobName);
    }
  }

  class BlobServiceClient {
    public readonly url: string;
    private readonly credential?: StorageSharedKeyCredential;

    constructor(url: string, credential?: StorageSharedKeyCredential) {
      this.url = url;
      this.credential = credential;
    }

    getContainerClient(containerName: string) {
      if (containerName === 'bad_container') {
        return new ContainerClientFailGetProperties(containerName);
      }
      if (this.credential?.accountName === 'bad_account_credentials') {
        return new ContainerClientFailUpload(containerName);
      }
      return new ContainerClient(containerName);
    }
  }

  class StorageSharedKeyCredential {
    readonly accountName;
    readonly accountKey;

    constructor(accountName: string, accountKey: string) {
      this.accountName = accountName;
      this.accountKey = accountKey;
    }
  }

  return {
    __esModule: true,
    BlobServiceClient,
    StorageSharedKeyCredential,
    BlockBlobClient,
  };
});

const getEntityRootDir = (entity: Entity) => {
  const {
    kind,
    metadata: { namespace, name },
  } = entity;

  return mockDir.resolve(namespace || DEFAULT_NAMESPACE, kind, name);
};

const logger = mockServices.logger.mock();

const createPublisherFromConfig = ({
  accountName = 'accountName',
  containerName = 'containerName',
  legacyUseCaseSensitiveTripletPaths = false,
}: {
  accountName?: string;
  containerName?: string;
  legacyUseCaseSensitiveTripletPaths?: boolean;
} = {}) => {
  const config = new ConfigReader({
    techdocs: {
      publisher: {
        type: 'azureBlobStorage',
        azureBlobStorage: {
          credentials: {
            accountName,
            accountKey: 'accountKey',
          },
          containerName,
        },
      },
      legacyUseCaseSensitiveTripletPaths,
    },
  });
  return AzureBlobStoragePublish.fromConfig(config, logger);
};

describe('AzureBlobStoragePublish', () => {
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

  const directory = getEntityRootDir(entity);

  beforeEach(() => {
    (logger.error as jest.Mock).mockClear();
  });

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
    mockDir.setContent({
      [directory]: files,
    });
  });

  describe('getReadiness', () => {
    it('should validate correct config', async () => {
      const publisher = createPublisherFromConfig();
      expect(await publisher.getReadiness()).toEqual({
        isAvailable: true,
      });
    });

    it('should reject incorrect config', async () => {
      const errorPublisher = createPublisherFromConfig({
        containerName: 'bad_container',
      });

      expect(await errorPublisher.getReadiness()).toEqual({
        isAvailable: false,
      });

      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining(
          `Could not retrieve metadata about the Azure Blob Storage container bad_container.`,
        ),
      );
    });
  });

  describe('publish', () => {
    it('should publish a directory', async () => {
      const publisher = createPublisherFromConfig();
      expect(await publisher.publish({ entity, directory })).toMatchObject({
        objects: expect.arrayContaining([
          'default/component/backstage/404.html',
          `default/component/backstage/index.html`,
          `default/component/backstage/assets/main.css`,
        ]),
      });
    });

    it('should reject output with a symlink pointing outside of it', async () => {
      const publisher = createPublisherFromConfig();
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
      const publisher = createPublisherFromConfig({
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

    it('should fail to publish a directory', async () => {
      const wrongPathToGeneratedDirectory = mockDir.resolve(
        'wrong',
        'path',
        'to',
        'generatedDirectory',
      );

      const publisher = createPublisherFromConfig({
        containerName: 'bad_container',
      });

      const fails = publisher.publish({
        entity,
        directory: wrongPathToGeneratedDirectory,
      });

      await expect(fails).rejects.toThrow(
        `Unable to upload file(s) to Azure. Error: Failed to read template directory: ENOENT: no such file or directory, scandir '${wrongPathToGeneratedDirectory}'`,
      );

      await expect(fails).rejects.toMatchObject({
        message: expect.stringContaining(wrongPathToGeneratedDirectory),
      });
    });

    it('reports an error when bad account credentials', async () => {
      const publisher = createPublisherFromConfig({
        accountName: 'bad_account_credentials',
      });

      let error;
      try {
        await publisher.publish({ entity, directory });
      } catch (e: any) {
        error = e;
      }

      expect(error.message).toContain(`Unable to upload file(s) to Azure`);

      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining(
          `Upload failed for ${path.join(
            directory,
            '404.html',
          )} with status code 500`,
        ),
      );
    });
  });

  describe('hasDocsBeenGenerated', () => {
    it('should check expected file', async () => {
      const publisher = createPublisherFromConfig();
      await publisher.publish({ entity, directory });
      expect(await publisher.hasDocsBeenGenerated(entity)).toBe(true);
    });

    it('should check expected file when legacy case flag is passed', async () => {
      const publisher = createPublisherFromConfig({
        legacyUseCaseSensitiveTripletPaths: true,
      });
      await publisher.publish({ entity, directory });
      expect(await publisher.hasDocsBeenGenerated(entity)).toBe(true);
    });

    it('should return false if docs has not been generated', async () => {
      const publisher = createPublisherFromConfig();
      expect(
        await publisher.hasDocsBeenGenerated({
          kind: 'triplet',
          metadata: {
            namespace: 'invalid',
            name: 'path',
          },
        } as Entity),
      ).toBe(false);
    });
  });

  describe('fetchTechDocsMetadata', () => {
    it('should return tech docs metadata', async () => {
      const publisher = createPublisherFromConfig();
      await publisher.publish({ entity, directory });
      expect(await publisher.fetchTechDocsMetadata(entityName)).toStrictEqual(
        techdocsMetadata,
      );
    });

    it('should return tech docs metadata even if the legacy case is enabled', async () => {
      const publisher = createPublisherFromConfig({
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

      const publisher = createPublisherFromConfig();
      await publisher.publish({ entity, directory });

      expect(await publisher.fetchTechDocsMetadata(entityName)).toStrictEqual(
        techdocsMetadata,
      );

      fs.writeFileSync(techdocsMetadataPath, techdocsMetadataContent);
    });

    it('should return an error if the techdocs_metadata.json file is not present', async () => {
      const publisher = createPublisherFromConfig();

      const invalidEntityName = {
        namespace: 'invalid',
        kind: 'triplet',
        name: 'path',
      };

      const techDocsMetadataFilePath = path.posix.join(
        ...Object.values(invalidEntityName),
        'techdocs_metadata.json',
      );

      const fails = publisher.fetchTechDocsMetadata(invalidEntityName);

      await expect(fails).rejects.toMatchObject({
        message: `TechDocs metadata fetch failed; caused by Error: The file ${techDocsMetadataFilePath} does not exist!`,
      });
    });
  });

  describe('docsRouter', () => {
    const entityTripletPath = `${entity.metadata.namespace}/${entity.kind}/${entity.metadata.name}`;

    let app: express.Express;

    beforeEach(async () => {
      const publisher = createPublisherFromConfig();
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
      const publisher = createPublisherFromConfig({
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

    it('should handle stream pipe errors', async () => {
      // Get BlockBlobClient from the mock module and replace the download method with a failing one
      const { BlockBlobClient } = jest.requireMock('@azure/storage-blob');
      const originalDownload = BlockBlobClient.prototype.download;
      BlockBlobClient.prototype.download = function () {
        return Promise.resolve({
          readableStreamBody: {
            pipe: () => {
              throw new Error('Pipe operation failed');
            },
          },
        });
      };

      const response = await request(app).get(
        `/${entityTripletPath}/index.html`,
      );

      BlockBlobClient.prototype.download = originalDownload;

      expect(response.status).toBe(404);
      expect(Buffer.from(response.text).toString('utf8')).toEqual(
        'File Not Found',
      );
    });

    it('should release the Azure stream if the client disconnects early', async () => {
      // Simulates a file that is still being downloaded from Azure
      const body = new Readable({ read() {} });
      body.push('partial content');
      const { BlockBlobClient } = jest.requireMock('@azure/storage-blob');
      const downloadSpy = jest
        .spyOn(BlockBlobClient.prototype, 'download')
        .mockResolvedValue({ readableStreamBody: body });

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
        downloadSpy.mockRestore();
        await once(server.close(), 'close');
      }
    });

    it('should release the Azure stream if the client disconnects before the download starts', async () => {
      const body = new Readable({ read() {} });
      let resolveDownload = (_value: unknown) => {};
      const downloadStarted = new Promise<void>(resolveStarted => {
        const { BlockBlobClient } = jest.requireMock('@azure/storage-blob');
        jest.spyOn(BlockBlobClient.prototype, 'download').mockImplementation(
          () =>
            new Promise(resolve => {
              resolveDownload = resolve;
              resolveStarted();
            }),
        );
      });

      const server = app.listen(0);
      try {
        const serverSocketClosed = once(server, 'connection').then(([socket]) =>
          once(socket, 'close'),
        );
        const { port } = server.address() as AddressInfo;
        const req = http.get(
          `http://localhost:${port}/${entityTripletPath}/index.html`,
        );
        req.on('error', () => {});

        await downloadStarted;
        req.destroy();
        await serverSocketClosed;

        resolveDownload({ readableStreamBody: body });
        await once(body, 'close');
        expect(body.destroyed).toBe(true);
      } finally {
        jest.restoreAllMocks();
        await once(server.close(), 'close');
      }
    });
  });
});
