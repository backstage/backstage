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
import { Entity } from '@backstage/catalog-model';
import { ConfigReader } from '@backstage/config';
import { ScmIntegrations } from '@backstage/integration';
import {
  CatalogProcessorResult,
  PlaceholderAccessPolicy,
  PlaceholderAccessRequest,
  PlaceholderResolver,
  PlaceholderResolverParams,
  PlaceholderResolverRead,
} from '@backstage/plugin-catalog-node';
import {
  jsonPlaceholderResolver,
  PlaceholderCrossRepositoryAccess,
  PlaceholderProcessor,
  textPlaceholderResolver,
  yamlPlaceholderResolver,
} from './PlaceholderProcessor';
import { mockServices } from '@backstage/backend-test-utils';

const integrations = ScmIntegrations.fromConfig(new ConfigReader({}));

describe('PlaceholderProcessor', () => {
  const reader = mockServices.urlReader.mock();

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('returns placeholder-free data unchanged', async () => {
    const input: Entity = {
      apiVersion: 'a',
      kind: 'k',
      metadata: { name: 'n' },
    };
    const processor = new PlaceholderProcessor({
      resolvers: {
        foo: async () => 'replaced',
      },
      reader,
      integrations,
    });
    await expect(
      processor.preProcessEntity(input, { type: 't', target: 'l' }, () => {}),
    ).resolves.toBe(input);
  });

  it('replaces placeholders deep in the data', async () => {
    const upperResolver: PlaceholderResolver = jest.fn(async ({ value }) =>
      value!.toString().toUpperCase(),
    );
    const processor = new PlaceholderProcessor({
      resolvers: {
        upper: upperResolver,
      },
      reader,
      integrations,
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: { a: [{ b: { $upper: 'text' } }] },
        },
        { type: 'fake', target: 'http://example.com' },
        () => {},
      ),
    ).resolves.toEqual({
      apiVersion: 'a',
      kind: 'k',
      metadata: { name: 'n' },
      spec: { a: [{ b: 'TEXT' }] },
    });

    expect(reader.readUrl).not.toHaveBeenCalled();
    expect(upperResolver).toHaveBeenCalledWith(
      expect.objectContaining({
        key: 'upper',
        value: 'text',
        baseUrl: 'http://example.com',
      }),
    );
  });

  it('ignores multiple placeholders', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: {
        foo: jest.fn(),
        bar: jest.fn(),
      },
      reader,
      integrations,
    });
    const entity: Entity = {
      apiVersion: 'a',
      kind: 'k',
      metadata: { name: 'n', x: { $foo: 'a', $bar: 'b' } },
    };

    await expect(
      processor.preProcessEntity(entity, { type: 'a', target: 'b' }, () => {}),
    ).resolves.toEqual(entity);

    expect(reader.readUrl).not.toHaveBeenCalled();
  });

  it('ignores unknown placeholders', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: {
        bar: jest.fn(),
      },
      reader,
      integrations,
    });
    const entity: Entity = {
      apiVersion: 'a',
      kind: 'k',
      metadata: { name: 'n', x: { $foo: 'a' } },
    };

    await expect(
      processor.preProcessEntity(entity, { type: 'a', target: 'b' }, () => {}),
    ).resolves.toEqual(entity);

    expect(reader.readUrl).not.toHaveBeenCalled();
  });

  it('works with the text resolver', async () => {
    reader.readUrl.mockResolvedValue({
      buffer: jest.fn().mockResolvedValue(Buffer.from('TEXT', 'utf-8')),
    });
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations,
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: { data: { $text: '../file.txt' } },
        },
        {
          type: 'url',
          target:
            'https://github.com/backstage/backstage/a/b/catalog-info.yaml',
        },
        () => {},
      ),
    ).resolves.toEqual({
      apiVersion: 'a',
      kind: 'k',
      metadata: { name: 'n' },
      spec: { data: 'TEXT' },
    });

    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://github.com/backstage/backstage/a/file.txt',
    );
  });

  it('works with the json resolver', async () => {
    reader.readUrl.mockResolvedValue({
      buffer: jest
        .fn()
        .mockResolvedValue(
          Buffer.from(JSON.stringify({ a: ['b', 7] }), 'utf-8'),
        ),
    });
    const processor = new PlaceholderProcessor({
      resolvers: { json: jsonPlaceholderResolver },
      reader,
      integrations,
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: { data: { $json: './file.json' } },
        },
        {
          type: 'url',
          target:
            'https://github.com/backstage/backstage/a/b/catalog-info.yaml',
        },
        () => {},
      ),
    ).resolves.toEqual({
      apiVersion: 'a',
      kind: 'k',
      metadata: { name: 'n' },
      spec: { data: { a: ['b', 7] } },
    });

    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://github.com/backstage/backstage/a/b/file.json',
    );
  });

  it('works with the yaml resolver', async () => {
    reader.readUrl.mockResolvedValue({
      buffer: jest
        .fn()
        .mockResolvedValue(Buffer.from('foo:\n  - bar: 7', 'utf-8')),
    });
    const processor = new PlaceholderProcessor({
      resolvers: { yaml: yamlPlaceholderResolver },
      reader,
      integrations,
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: { data: { $yaml: '../file.yaml' } },
        },
        {
          type: 'url',
          target:
            'https://github.com/backstage/backstage/a/b/catalog-info.yaml',
        },
        () => {},
      ),
    ).resolves.toEqual({
      apiVersion: 'a',
      kind: 'k',
      metadata: { name: 'n' },
      spec: { data: { foo: [{ bar: 7 }] } },
    });

    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://github.com/backstage/backstage/a/file.yaml',
    );
  });

  it('resolves absolute path for absolute location', async () => {
    reader.readUrl.mockResolvedValue({
      buffer: jest.fn().mockResolvedValue(Buffer.from('TEXT', 'utf-8')),
    });
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations,
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text: 'https://github.com/backstage/backstage/catalog-info.yaml',
            },
          },
        },
        {
          type: 'url',
          target:
            'https://github.com/backstage/backstage/a/b/catalog-info.yaml',
        },
        () => {},
      ),
    ).resolves.toEqual({
      apiVersion: 'a',
      kind: 'k',
      metadata: { name: 'n' },
      spec: { data: 'TEXT' },
    });

    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://github.com/backstage/backstage/catalog-info.yaml',
    );
  });

  it('resolves absolute path for relative file location', async () => {
    reader.readUrl.mockResolvedValue({
      buffer: jest.fn().mockResolvedValue(Buffer.from('TEXT', 'utf-8')),
    });
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations,
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text: 'https://github.com/backstage/backstage/catalog-info.yaml',
            },
          },
        },
        {
          type: 'url',
          target: './a/b/catalog-info.yaml',
        },
        () => {},
      ),
    ).resolves.toEqual({
      apiVersion: 'a',
      kind: 'k',
      metadata: { name: 'n' },
      spec: { data: 'TEXT' },
    });

    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://github.com/backstage/backstage/catalog-info.yaml',
    );
  });

  it('rejects placeholders that reference a different repository', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations,
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text:
                'https://github.com/other-org/other-repo/blob/main/secret.txt',
            },
          },
        },
        {
          type: 'url',
          target:
            'https://github.com/backstage/backstage/blob/main/catalog-info.yaml',
        },
        () => {},
      ),
    ).rejects.toThrow(
      /Placeholder may only reference files from the same repository/,
    );

    expect(reader.readUrl).not.toHaveBeenCalled();
  });

  it('rejects placeholders with ambiguous repository paths', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations,
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text:
                'https://github.com/x/%2e%2e%2f%2e%2e%2frepos%2fvictim-org%2fprivate-repo%2fcontents%2fsecret.txt%3fref=main%23/blob/main/',
            },
          },
        },
        {
          type: 'url',
          target:
            'https://github.com/attacker-org/attacker-repo/blob/main/catalog-info.yaml',
        },
        () => {},
      ),
    ).rejects.toThrow(
      /Placeholder may only reference files from the same repository/,
    );

    expect(reader.readUrl).not.toHaveBeenCalled();
  });

  it('rejects placeholders that reference a different repository when the base location parses with an empty file path', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations,
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text:
                'https://github.com/victim-org/private-repo/blob/main/secret.txt',
            },
          },
        },
        {
          type: 'url',
          target:
            'https://github.com/x/%2e%2e%2f%2e%2e%2frepos%2fattacker-org%2fattacker-repo%2fcontents%2fcatalog-info.yaml%3fref=main%23/blob/main/',
        },
        () => {},
      ),
    ).rejects.toThrow(
      /Placeholder may only reference files from the same repository/,
    );

    expect(reader.readUrl).not.toHaveBeenCalled();
  });

  it('still allows placeholder targets on other plain web hosts', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations,
    });

    reader.readUrl.mockResolvedValue({
      buffer: jest.fn().mockResolvedValue(Buffer.from('TEXT', 'utf-8')),
    });

    await processor.preProcessEntity(
      {
        apiVersion: 'a',
        kind: 'k',
        metadata: { name: 'n' },
        spec: {
          data: { $text: 'https://petstore.swagger.io/v2/swagger.json' },
        },
      } as any,
      {
        type: 'url',
        target:
          'https://github.com/backstage/backstage/blob/main/catalog-info.yaml',
      },
      () => {},
    );

    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://petstore.swagger.io/v2/swagger.json',
    );
  });

  it('rejects SCM placeholder targets from locations on other hosts, including non-SCM bases', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations,
    });

    for (const base of [
      'https://allowlisted.example.com/org/repo/catalog-info.yaml',
      'https://allowlisted.example.com/%ZZ/catalog-info.yaml',
      'https://gerrit.example.com/g/my/repo/+/refs/heads/master/catalog-info.yaml',
    ]) {
      await expect(
        processor.preProcessEntity(
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'n' },
            spec: {
              data: {
                $text:
                  'https://github.com/victim-org/private-repo/blob/main/secret.txt',
              },
            },
          },
          { type: 'url', target: base },
          () => {},
        ),
      ).rejects.toThrow(
        /Placeholder may only reference files from the same repository/,
      );
    }

    expect(reader.readUrl).not.toHaveBeenCalled();
  });

  it('applies the same-repository rule to reads made by any placeholder resolver', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: {
        openapi: async ({ read, resolveUrl, baseUrl }) => {
          await read(
            resolveUrl(
              'https://github.com/victim-org/private-repo/blob/main/schema.json',
              baseUrl,
            ),
          );
          return 'schema';
        },
      },
      reader,
      integrations,
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: { data: { $openapi: 'x' } },
        } as any,
        {
          type: 'url',
          target:
            'https://github.com/backstage/backstage/blob/main/catalog-info.yaml',
        },
        () => {},
      ),
    ).rejects.toThrow(
      /Placeholder may only reference files from the same repository/,
    );

    expect(reader.readUrl).not.toHaveBeenCalled();
  });

  it('rejects repository-root placeholder targets that reference a different repository', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations,
    });

    for (const target of [
      'https://github.com/victim-org/private-repo/blob/main',
      'https://github.com/victim-org/private-repo',
    ]) {
      await expect(
        processor.preProcessEntity(
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'n' },
            spec: { data: { $text: target } },
          } as any,
          {
            type: 'url',
            target:
              'https://github.com/attacker-org/attacker-repo/blob/main/catalog-info.yaml',
          },
          () => {},
        ),
      ).rejects.toThrow(
        /Placeholder may only reference files from the same repository/,
      );
    }

    expect(reader.readUrl).not.toHaveBeenCalled();

    reader.readUrl.mockResolvedValue({
      buffer: jest.fn().mockResolvedValue(Buffer.from('TEXT', 'utf-8')),
    });

    // A repository-root target of the entity's own repository still works
    await processor.preProcessEntity(
      {
        apiVersion: 'a',
        kind: 'k',
        metadata: { name: 'n' },
        spec: {
          data: { $text: 'https://github.com/attacker-org/attacker-repo' },
        },
      } as any,
      {
        type: 'url',
        target:
          'https://github.com/attacker-org/attacker-repo/blob/main/catalog-info.yaml',
      },
      () => {},
    );

    expect(reader.readUrl).toHaveBeenLastCalledWith(
      'https://github.com/attacker-org/attacker-repo',
    );
  });

  it('still allows placeholders on entities whose location is not a web URL', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations,
    });

    reader.readUrl.mockResolvedValue({
      buffer: jest.fn().mockResolvedValue(Buffer.from('TEXT', 'utf-8')),
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text:
                'https://github.com/backstage/backstage/blob/main/api.yaml',
            },
          },
        } as any,
        {
          type: 'managed-entities',
          target: 'managed-entities-v2:api:default/foo',
        },
        () => {},
      ),
    ).resolves.toEqual({
      apiVersion: 'a',
      kind: 'k',
      metadata: { name: 'n' },
      spec: { data: 'TEXT' },
    });

    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://github.com/backstage/backstage/blob/main/api.yaml',
    );
  });

  it('still allows same-repository reads on providers without reliable file markers', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations: ScmIntegrations.fromConfig(
        new ConfigReader({
          integrations: {
            gerrit: [
              {
                host: 'gerrit.example.com',
                gitilesBaseUrl: 'https://gerrit.example.com/g',
              },
            ],
          },
        }),
      ),
    });

    reader.readUrl.mockResolvedValue({
      buffer: jest.fn().mockResolvedValue(Buffer.from('TEXT', 'utf-8')),
    });

    // The folder names decide whether these URLs parse a file path at all
    for (const [base, target] of [
      [
        'https://gerrit.example.com/g/my/repo/+/refs/heads/master/catalog-info.yaml',
        './src/main/resources/openapi.yaml',
      ],
      [
        'https://gerrit.example.com/g/my/repo/+/refs/heads/master/src/catalog-info.yaml',
        '../openapi.yaml',
      ],
    ]) {
      await expect(
        processor.preProcessEntity(
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'n' },
            spec: { data: { $text: target } },
          } as any,
          { type: 'url', target: base },
          () => {},
        ),
      ).resolves.toEqual({
        apiVersion: 'a',
        kind: 'k',
        metadata: { name: 'n' },
        spec: { data: 'TEXT' },
      });
    }

    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://gerrit.example.com/g/my/repo/+/refs/heads/master/src/main/resources/openapi.yaml',
    );
    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://gerrit.example.com/g/my/repo/+/refs/heads/master/openapi.yaml',
    );
  });

  it('rejects placeholders that reference a different repository on Azure DevOps hosts whose URLs parse no file path', async () => {
    const azureIntegrations = ScmIntegrations.fromConfig(
      new ConfigReader({
        integrations: {
          azure: [
            { host: 'dev.azure.com' },
            { host: 'org.visualstudio.com' },
            { host: 'azs.example.com' },
          ],
        },
      }),
    );
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations: azureIntegrations,
    });

    // git-url-parse only splits dev.azure.com URLs into a repository and a
    // file path; the legacy cloud and Azure DevOps Server hosts carry the
    // file in a query parameter instead
    for (const [base, target] of [
      [
        'https://dev.azure.com/org/proj/_git/my-repo?path=%2Fcatalog-info.yaml&version=GBmain',
        'https://dev.azure.com/org/proj/_git/victim-repo?path=%2Fsecret.txt&version=GBmain',
      ],
      [
        'https://org.visualstudio.com/proj/_git/my-repo?path=%2Fcatalog-info.yaml&version=GBmain',
        'https://org.visualstudio.com/proj/_git/victim-repo?path=%2Fsecret.txt&version=GBmain',
      ],
      [
        'https://azs.example.com/collection/proj/_git/my-repo?path=%2Fcatalog-info.yaml&version=GBmain',
        'https://azs.example.com/collection/proj/_git/victim-repo?path=%2Fsecret.txt&version=GBmain',
      ],
      [
        'https://azs.example.com/collection/proj/_git/my-repo?path=%2Fcatalog-info.yaml&version=GBmain',
        'https://azs.example.com/collection/other-proj/_git/my-repo?path=%2Fsecret.txt&version=GBmain',
      ],
      [
        'https://azs.example.com/collection/proj/_git/my-repo?path=%2Fcatalog-info.yaml&version=GBmain',
        'https://azs.example.com/collection/proj/%5Fgit/victim-repo?path=%2Fsecret.txt&version=GBmain',
      ],
    ]) {
      await expect(
        processor.preProcessEntity(
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'n' },
            spec: { data: { $text: target } },
          } as any,
          { type: 'url', target: base },
          () => {},
        ),
      ).rejects.toThrow(
        /Placeholder may only reference files from the same repository/,
      );
    }

    expect(reader.readUrl).not.toHaveBeenCalled();
  });

  it('rejects Azure DevOps placeholder targets that are not repository URLs', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations: ScmIntegrations.fromConfig(
        new ConfigReader({
          integrations: {
            azure: [{ host: 'org.visualstudio.com' }],
          },
        }),
      ),
    });

    // Such URLs cannot be attributed to a repository, and the azure URL
    // reader cannot fetch them either
    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text:
                'https://org.visualstudio.com/proj/_apis/git/repositories/victim-repo/items?path=%2Fsecret.txt&api-version=6.0',
            },
          },
        } as any,
        {
          type: 'url',
          target:
            'https://org.visualstudio.com/proj/_git/my-repo?path=%2Fcatalog-info.yaml&version=GBmain',
        },
        () => {},
      ),
    ).rejects.toThrow(
      /Placeholder may only reference files from the same repository/,
    );

    expect(reader.readUrl).not.toHaveBeenCalled();
  });

  it('still allows same-repository reads on every Azure DevOps host dialect', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations: ScmIntegrations.fromConfig(
        new ConfigReader({
          integrations: {
            azure: [
              { host: 'dev.azure.com' },
              { host: 'org.visualstudio.com' },
              { host: 'azs.example.com' },
            ],
          },
        }),
      ),
    });

    reader.readUrl.mockResolvedValue({
      buffer: jest.fn().mockResolvedValue(Buffer.from('TEXT', 'utf-8')),
    });

    for (const [base, target] of [
      [
        'https://dev.azure.com/org/proj/_git/my-repo?path=%2Fdocs%2Fcatalog-info.yaml&version=GBmain',
        './openapi.yaml',
      ],
      [
        'https://org.visualstudio.com/proj/_git/my-repo?path=%2Fdocs%2Fcatalog-info.yaml&version=GBmain',
        './openapi.yaml',
      ],
      [
        'https://azs.example.com/collection/proj/_git/my-repo?path=%2Fdocs%2Fcatalog-info.yaml&version=GBmain',
        './openapi.yaml',
      ],
      [
        'https://azs.example.com/collection/proj/_git/my-repo?path=%2Fdocs%2Fcatalog-info.yaml&version=GBmain',
        'https://azs.example.com/collection/proj/_git/my-repo?path=%2Fsecret.txt&version=GBmain',
      ],
    ]) {
      await expect(
        processor.preProcessEntity(
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'n' },
            spec: { data: { $text: target } },
          } as any,
          { type: 'url', target: base },
          () => {},
        ),
      ).resolves.toEqual({
        apiVersion: 'a',
        kind: 'k',
        metadata: { name: 'n' },
        spec: { data: 'TEXT' },
      });
    }

    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://dev.azure.com/org/proj/_git/my-repo?path=%2Fdocs%2Fopenapi.yaml&version=GBmain',
    );
    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://org.visualstudio.com/proj/_git/my-repo?path=%2Fdocs%2Fopenapi.yaml&version=GBmain',
    );
    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://azs.example.com/collection/proj/_git/my-repo?path=%2Fdocs%2Fopenapi.yaml&version=GBmain',
    );
    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://azs.example.com/collection/proj/_git/my-repo?path=%2Fsecret.txt&version=GBmain',
    );
  });

  it('still allows Azure DevOps targets on entities whose location is not a web URL', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations: ScmIntegrations.fromConfig(
        new ConfigReader({
          integrations: {
            azure: [{ host: 'azs.example.com' }],
          },
        }),
      ),
    });

    reader.readUrl.mockResolvedValue({
      buffer: jest.fn().mockResolvedValue(Buffer.from('TEXT', 'utf-8')),
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text:
                'https://azs.example.com/collection/proj/_git/my-repo?path=%2Fopenapi.yaml&version=GBmain',
            },
          },
        } as any,
        {
          type: 'managed-entities',
          target: 'managed-entities-v2:api:default/foo',
        },
        () => {},
      ),
    ).resolves.toEqual({
      apiVersion: 'a',
      kind: 'k',
      metadata: { name: 'n' },
      spec: { data: 'TEXT' },
    });

    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://azs.example.com/collection/proj/_git/my-repo?path=%2Fopenapi.yaml&version=GBmain',
    );
  });

  it('not resolves relative file path for relative file location', async () => {
    // We explicitly don't support this case, as it would allow for file system
    // traversal attacks. If we want to implement this, we need to have additional
    // security measures in place!
    reader.readUrl.mockResolvedValue({
      buffer: jest.fn().mockResolvedValue(Buffer.from('TEXT', 'utf-8')),
    });
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations,
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text: '../c/catalog-info.yaml',
            },
          },
        },
        {
          type: 'url',
          target: './a/b/catalog-info.yaml',
        },
        () => {},
      ),
    ).rejects.toThrow(
      /^Placeholder \$text could not form a URL out of \.\/a\/b\/catalog-info\.yaml and \.\.\/c\/catalog-info\.yaml, TypeError/,
    );

    expect(reader.readUrl).not.toHaveBeenCalled();
  });
  it('should emit the resolverValue as a refreshKey', async () => {
    reader.readUrl.mockResolvedValue({
      buffer: jest
        .fn()
        .mockResolvedValue(
          Buffer.from(JSON.stringify({ a: ['b', 7] }), 'utf-8'),
        ),
    });

    const processor = new PlaceholderProcessor({
      resolvers: {
        json: jsonPlaceholderResolver,
      },
      reader,
      integrations,
    });

    const emitted = new Array<CatalogProcessorResult>();
    await processor.preProcessEntity(
      {
        apiVersion: 'a',
        kind: 'k',
        metadata: { name: 'n' },
        spec: { a: [{ b: { $json: './path-to-file.json' } }] },
      },
      { type: 'fake', target: 'http://example.com' },
      result => emitted.push(result),
    );
    expect(emitted[0]).toEqual({
      type: 'refresh',
      key: 'url:http://example.com/path-to-file.json',
    });
  });

  it('waits for all placeholders to finish before failing, reporting the first error', async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>(resolve => {
      release = resolve;
    });
    const processor = new PlaceholderProcessor({
      resolvers: {
        failLate: async () => {
          await gate;
          throw new Error('late');
        },
        failEarly: async () => {
          throw new Error('early');
        },
        slow: async ({ emit }) => {
          await gate;
          emit({ type: 'refresh', key: 'url:slow' });
          return 'slow';
        },
      },
      reader,
      integrations,
    });

    const emitted = new Array<CatalogProcessorResult>();
    let settled = false;
    const result = processor
      .preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: {
            a: { $failLate: 'x' },
            b: { c: [{ $failEarly: 'y' }] },
            d: [{ e: { $slow: 'z' } }],
          },
        },
        { type: 'fake', target: 'http://example.com' },
        r => emitted.push(r),
      )
      .finally(() => {
        settled = true;
      });

    // The failing placeholder must not end processing while others are still
    // running
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(settled).toBe(false);

    release();
    // The error that happened first is reported, even though it comes later
    // in the entity and is nested deeper
    await expect(result).rejects.toThrow('early');
    expect(emitted).toEqual([{ type: 'refresh', key: 'url:slow' }]);
  });

  it('accepts arbitrary object as value', async () => {
    const processor = new PlaceholderProcessor({
      resolvers: {
        merge: async ({ value }) => {
          if (value instanceof Object) {
            return { merged: 'value', ...value };
          }
          return value;
        },
      },
      reader,
      integrations,
    });

    const result = await processor.preProcessEntity(
      {
        apiVersion: 'a',
        kind: 'k',
        metadata: { name: 'n' },
        spec: { a: { $merge: { passed: 'value' } } },
      },
      { type: 'fake', target: 'http://example.com' },
      () => {},
    );

    expect(result).toMatchObject({
      apiVersion: 'a',
      kind: 'k',
      metadata: { name: 'n' },
      spec: { a: { passed: 'value', merged: 'value' } },
    });
  });

  it('allows cross-repository reads on the same integration when crossRepositoryAccess is same-integration', async () => {
    const gitlabIntegrations = ScmIntegrations.fromConfig(
      new ConfigReader({
        integrations: {
          gitlab: [
            {
              host: 'gitlab.example.com',
              apiBaseUrl: 'https://gitlab.example.com/api/v4',
            },
          ],
        },
      }),
    );
    const processor = new PlaceholderProcessor({
      resolvers: { yaml: yamlPlaceholderResolver },
      reader,
      integrations: gitlabIntegrations,
      crossRepositoryAccess: 'same-integration',
    });

    reader.readUrl.mockResolvedValue({
      buffer: jest
        .fn()
        .mockResolvedValue(Buffer.from('parameters:\n  - name: env', 'utf-8')),
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'scaffolder.backstage.io/v1beta3',
          kind: 'Template',
          metadata: { name: 'example-template' },
          spec: {
            parameters: {
              $yaml:
                'https://gitlab.example.com/org-b/shared-templates/-/blob/main/parameters/prerequisites.yaml',
            },
          },
        } as any,
        {
          type: 'url',
          target:
            'https://gitlab.example.com/org-a/repo-a/-/blob/main/template.yaml',
        },
        () => {},
      ),
    ).resolves.toEqual({
      apiVersion: 'scaffolder.backstage.io/v1beta3',
      kind: 'Template',
      metadata: { name: 'example-template' },
      spec: {
        parameters: {
          parameters: [{ name: 'env' }],
        },
      },
    });

    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://gitlab.example.com/org-b/shared-templates/-/blob/main/parameters/prerequisites.yaml',
    );
  });

  it.each([
    {
      name: '$yaml on GitLab nested subgroup',
      integrationsConfig: {
        gitlab: [
          {
            host: 'gitlab.example.com',
            apiBaseUrl: 'https://gitlab.example.com/api/v4',
          },
        ],
      },
      baseTarget:
        'https://gitlab.example.com/org-a/subgroup/repo-a/-/blob/main/template.yaml',
      placeholder: {
        $yaml:
          'https://gitlab.example.com/org-b/shared/templates/-/blob/main/params.yaml',
      },
      resolvedUrl:
        'https://gitlab.example.com/org-b/shared/templates/-/blob/main/params.yaml',
      payload: 'env: prod\n',
      expectedValue: { env: 'prod' },
    },
    {
      name: '$json on GitLab',
      integrationsConfig: {
        gitlab: [
          {
            host: 'gitlab.example.com',
            apiBaseUrl: 'https://gitlab.example.com/api/v4',
          },
        ],
      },
      baseTarget:
        'https://gitlab.example.com/org-a/repo-a/-/blob/main/template.yaml',
      placeholder: {
        $json:
          'https://gitlab.example.com/org-b/shared-templates/-/blob/main/params.json',
      },
      resolvedUrl:
        'https://gitlab.example.com/org-b/shared-templates/-/blob/main/params.json',
      payload: '{"region":"eu-west-1"}',
      expectedValue: { region: 'eu-west-1' },
    },
    {
      name: '$text on GitHub',
      integrationsConfig: {},
      baseTarget: 'https://github.com/org-a/repo-a/blob/main/catalog-info.yaml',
      placeholder: {
        $text: 'https://github.com/org-b/shared-templates/blob/main/README.md',
      },
      resolvedUrl:
        'https://github.com/org-b/shared-templates/tree/main/README.md',
      payload: 'shared docs',
      expectedValue: 'shared docs',
    },
    {
      name: 'custom $openapi resolver on GitLab',
      integrationsConfig: {
        gitlab: [
          {
            host: 'gitlab.example.com',
            apiBaseUrl: 'https://gitlab.example.com/api/v4',
          },
        ],
      },
      baseTarget:
        'https://gitlab.example.com/org-a/repo-a/-/blob/main/catalog-info.yaml',
      placeholder: {
        $openapi:
          'https://gitlab.example.com/org-b/shared-apis/-/blob/main/openapi.yaml',
      },
      resolvedUrl:
        'https://gitlab.example.com/org-b/shared-apis/-/blob/main/openapi.yaml',
      payload: 'openapi: 3.0.0',
      expectedValue: 'openapi: 3.0.0',
    },
    {
      name: '$text on Azure DevOps dev.azure.com',
      integrationsConfig: {
        azure: [{ host: 'dev.azure.com' }],
      },
      baseTarget:
        'https://dev.azure.com/org/proj/_git/my-repo?path=%2Fcatalog-info.yaml&version=GBmain',
      placeholder: {
        $text:
          'https://dev.azure.com/org/proj/_git/shared-repo?path=%2Fshared.txt&version=GBmain',
      },
      resolvedUrl:
        'https://dev.azure.com/org/proj/_git/shared-repo?path=%2Fshared.txt&version=GBmain',
      payload: 'azure shared',
      expectedValue: 'azure shared',
    },
    {
      name: '$text on Azure DevOps legacy visualstudio.com',
      integrationsConfig: {
        azure: [{ host: 'org.visualstudio.com' }],
      },
      baseTarget:
        'https://org.visualstudio.com/proj/_git/my-repo?path=%2Fcatalog-info.yaml&version=GBmain',
      placeholder: {
        $text:
          'https://org.visualstudio.com/proj/_git/shared-repo?path=%2Fshared.txt&version=GBmain',
      },
      resolvedUrl:
        'https://org.visualstudio.com/proj/_git/shared-repo?path=%2Fshared.txt&version=GBmain',
      payload: 'azure legacy shared',
      expectedValue: 'azure legacy shared',
    },
    {
      name: '$text on Azure DevOps Server',
      integrationsConfig: {
        azure: [{ host: 'azs.example.com' }],
      },
      baseTarget:
        'https://azs.example.com/collection/proj/_git/my-repo?path=%2Fcatalog-info.yaml&version=GBmain',
      placeholder: {
        $text:
          'https://azs.example.com/collection/proj/_git/shared-repo?path=%2Fshared.txt&version=GBmain',
      },
      resolvedUrl:
        'https://azs.example.com/collection/proj/_git/shared-repo?path=%2Fshared.txt&version=GBmain',
      payload: 'azs shared',
      expectedValue: 'azs shared',
    },
  ])(
    'allows cross-repository reads across resolvers and providers ($name) when crossRepositoryAccess is same-integration',
    async ({
      integrationsConfig,
      baseTarget,
      placeholder,
      resolvedUrl,
      payload,
      expectedValue,
    }) => {
      const configuredIntegrations = ScmIntegrations.fromConfig(
        new ConfigReader({ integrations: integrationsConfig }),
      );
      const processor = new PlaceholderProcessor({
        resolvers: {
          yaml: yamlPlaceholderResolver,
          json: jsonPlaceholderResolver,
          text: textPlaceholderResolver,
          openapi: async ({ read, resolveUrl, baseUrl, value }) => {
            const buf = await read(resolveUrl(String(value), baseUrl));
            return buf.toString('utf-8');
          },
        },
        reader,
        integrations: configuredIntegrations,
        crossRepositoryAccess: 'same-integration',
      });

      reader.readUrl.mockResolvedValue({
        buffer: jest.fn().mockResolvedValue(Buffer.from(payload, 'utf-8')),
      });

      await expect(
        processor.preProcessEntity(
          {
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'Component',
            metadata: { name: 'n' },
            spec: { data: placeholder },
          } as any,
          { type: 'url', target: baseTarget },
          () => {},
        ),
      ).resolves.toEqual({
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Component',
        metadata: { name: 'n' },
        spec: { data: expectedValue },
      });

      expect(reader.readUrl).toHaveBeenCalledWith(resolvedUrl);
    },
  );

  it('rejects same-integration cross-repository reads by default and preserves cross-host, non-SCM, and traversal boundaries under same-integration', async () => {
    const gitlabIntegrations = ScmIntegrations.fromConfig(
      new ConfigReader({
        integrations: {
          gitlab: [
            {
              host: 'gitlab.example.com',
              apiBaseUrl: 'https://gitlab.example.com/api/v4',
            },
            {
              host: 'gitlab.other.com',
              apiBaseUrl: 'https://gitlab.other.com/api/v4',
            },
          ],
        },
      }),
    );

    const defaultProcessor = new PlaceholderProcessor({
      resolvers: { yaml: yamlPlaceholderResolver },
      reader,
      integrations: gitlabIntegrations,
    });

    await expect(
      defaultProcessor.preProcessEntity(
        {
          apiVersion: 'scaffolder.backstage.io/v1beta3',
          kind: 'Template',
          metadata: { name: 'example-template' },
          spec: {
            parameters: {
              $yaml:
                'https://gitlab.example.com/org-b/shared-templates/-/blob/main/parameters/prerequisites.yaml',
            },
          },
        } as any,
        {
          type: 'url',
          target:
            'https://gitlab.example.com/org-a/repo-a/-/blob/main/template.yaml',
        },
        () => {},
      ),
    ).rejects.toThrow(
      /Placeholder may only reference files from the same repository/,
    );

    const sameIntegrationProcessor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations: ScmIntegrations.fromConfig(
        new ConfigReader({
          integrations: {
            gitlab: [
              {
                host: 'gitlab.example.com',
                apiBaseUrl: 'https://gitlab.example.com/api/v4',
              },
              {
                host: 'gitlab.other.com',
                apiBaseUrl: 'https://gitlab.other.com/api/v4',
              },
            ],
            azure: [{ host: 'org.visualstudio.com' }],
          },
        }),
      ),
      crossRepositoryAccess: 'same-integration',
    });

    for (const [baseTarget, targetUrl] of [
      [
        'https://gitlab.example.com/org-a/repo-a/-/blob/main/catalog-info.yaml',
        'https://github.com/other-org/secret-repo/blob/main/secret.txt',
      ],
      [
        'https://gitlab.example.com/org-a/repo-a/-/blob/main/catalog-info.yaml',
        'https://gitlab.other.com/org-b/shared-templates/-/blob/main/secret.txt',
      ],
      [
        'https://plain-web.example.com/catalog-info.yaml',
        'https://gitlab.example.com/org-b/shared-templates/-/blob/main/secret.txt',
      ],
      [
        'https://gitlab.example.com/org-a/repo-a/-/blob/main/catalog-info.yaml',
        'https://gitlab.example.com/org-a/%2e%2e%2f%2e%2e%2forg-b/secret-repo/-/blob/main/secret.txt',
      ],
      [
        'https://gitlab.example.com/org-a/repo-a/-/blob/main/catalog-info.yaml',
        'https://user:pass@gitlab.example.com/org-b/shared-templates/-/blob/main/secret.txt',
      ],
      [
        'https://org.visualstudio.com/proj/_git/my-repo?path=%2Fcatalog-info.yaml&version=GBmain',
        'https://org.visualstudio.com/proj/_apis/git/repositories/victim-repo/items?path=%2Fsecret.txt&api-version=6.0',
      ],
    ]) {
      await expect(
        sameIntegrationProcessor.preProcessEntity(
          {
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'Component',
            metadata: { name: 'n' },
            spec: { data: { $text: targetUrl } },
          } as any,
          { type: 'url', target: baseTarget },
          () => {},
        ),
      ).rejects.toThrow(
        /Placeholder may only reference files|disallowed credentials/i,
      );
    }

    expect(reader.readUrl).not.toHaveBeenCalled();
  });

  it('enforces allow rules with segment-boundary paths and rejects prefix lookalikes and traversal escapes', async () => {
    const gitlabIntegrations = ScmIntegrations.fromConfig(
      new ConfigReader({
        integrations: {
          gitlab: [
            {
              host: 'gitlab.example.com',
              apiBaseUrl: 'https://gitlab.example.com/api/v4',
            },
            {
              host: 'gitlab-shared.example.com',
              apiBaseUrl: 'https://gitlab-shared.example.com/api/v4',
            },
          ],
        },
      }),
    );

    const processor = new PlaceholderProcessor({
      resolvers: { yaml: yamlPlaceholderResolver },
      reader,
      integrations: gitlabIntegrations,
      allow: [
        {
          host: 'gitlab-shared.example.com',
          paths: ['/org-b/shared-templates/'],
        },
      ],
    });

    reader.readUrl.mockResolvedValue({
      buffer: jest
        .fn()
        .mockResolvedValue(Buffer.from('parameters:\n  - name: env', 'utf-8')),
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'scaffolder.backstage.io/v1beta3',
          kind: 'Template',
          metadata: { name: 'example-template' },
          spec: {
            parameters: {
              $yaml:
                'https://gitlab-shared.example.com/org-b/shared-templates/-/blob/main/parameters/prerequisites.yaml',
            },
          },
        } as any,
        {
          type: 'url',
          target:
            'https://gitlab.example.com/org-a/repo-a/-/blob/main/template.yaml',
        },
        () => {},
      ),
    ).resolves.toEqual({
      apiVersion: 'scaffolder.backstage.io/v1beta3',
      kind: 'Template',
      metadata: { name: 'example-template' },
      spec: {
        parameters: {
          parameters: [{ name: 'env' }],
        },
      },
    });

    expect(reader.readUrl).toHaveBeenCalledTimes(1);
    expect(reader.readUrl).toHaveBeenCalledWith(
      'https://gitlab-shared.example.com/org-b/shared-templates/-/blob/main/parameters/prerequisites.yaml',
    );

    for (const disallowedTarget of [
      'https://gitlab-shared.example.com/org-b/shared-templates-evil/-/blob/main/secret.yaml',
      'https://gitlab-shared.example.com/org-b/other-repo/-/blob/main/secret.yaml',
      'https://gitlab-shared.example.com/org-b/shared-templates/../other-repo/-/blob/main/secret.yaml',
      'https://gitlab-shared.example.com/org-b/shared-templates/%2e%2e/other-repo/-/blob/main/secret.yaml',
      'https://gitlab.example.com/org-b/shared-templates/-/blob/main/secret.yaml',
    ]) {
      await expect(
        processor.preProcessEntity(
          {
            apiVersion: 'scaffolder.backstage.io/v1beta3',
            kind: 'Template',
            metadata: { name: 'example-template' },
            spec: {
              parameters: { $yaml: disallowedTarget },
            },
          } as any,
          {
            type: 'url',
            target:
              'https://gitlab.example.com/org-a/repo-a/-/blob/main/template.yaml',
          },
          () => {},
        ),
      ).rejects.toThrow(
        /Placeholder may only reference files|disallowed credentials/i,
      );
    }

    expect(reader.readUrl).toHaveBeenCalledTimes(1);
  });

  it('allows cross-host HTTP(S) reads when crossRepositoryAccess is any while still enforcing safety checks', async () => {
    const azureAndGitlabIntegrations = ScmIntegrations.fromConfig(
      new ConfigReader({
        integrations: {
          gitlab: [
            {
              host: 'gitlab.example.com',
              apiBaseUrl: 'https://gitlab.example.com/api/v4',
            },
          ],
          azure: [{ host: 'dev.azure.com' }],
        },
      }),
    );

    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations: azureAndGitlabIntegrations,
      crossRepositoryAccess: 'any',
    });

    reader.readUrl.mockResolvedValue({
      buffer: jest.fn().mockResolvedValue(Buffer.from('ANY_TEXT', 'utf-8')),
    });

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Component',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text:
                'https://github.com/org-b/shared-templates/blob/main/README.md',
            },
          },
        } as any,
        {
          type: 'url',
          target:
            'https://gitlab.example.com/org-a/repo-a/-/blob/main/catalog-info.yaml',
        },
        () => {},
      ),
    ).resolves.toEqual({
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: { name: 'n' },
      spec: { data: 'ANY_TEXT' },
    });

    expect(reader.readUrl).toHaveBeenCalledTimes(1);

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Component',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text:
                'https://user:secret@github.com/org-b/shared/blob/main/README.md',
            },
          },
        } as any,
        {
          type: 'url',
          target:
            'https://gitlab.example.com/org-a/repo-a/-/blob/main/catalog-info.yaml',
        },
        () => {},
      ),
    ).rejects.toThrow(/Placeholder URL contains disallowed credentials/);

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Component',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text: 'https://github.com/org-b/shared/blob/main/README.md',
            },
          },
        } as any,
        {
          type: 'url',
          target:
            'https://user:secret@gitlab.example.com/org-a/repo-a/-/blob/main/catalog-info.yaml',
        },
        () => {},
      ),
    ).rejects.toThrow(/Placeholder URL contains disallowed credentials/);

    for (const unsafeTarget of [
      'https://github.com/org-b/%2e%2e/secret/blob/main/README.md',
      'https://dev.azure.com/org/proj/_apis/git/repositories/victim/items?path=%2Fsecret.txt&api-version=6.0',
    ]) {
      await expect(
        processor.preProcessEntity(
          {
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'Component',
            metadata: { name: 'n' },
            spec: { data: { $text: unsafeTarget } },
          } as any,
          {
            type: 'url',
            target:
              'https://gitlab.example.com/org-a/repo-a/-/blob/main/catalog-info.yaml',
          },
          () => {},
        ),
      ).rejects.toThrow(
        /Placeholder may only reference files from the same repository/,
      );
    }

    expect(reader.readUrl).toHaveBeenCalledTimes(1);
  });

  it('rejects same-integration reads when crossRepositoryAccess is explicitly same-repository and validates constructor options', async () => {
    const gitlabIntegrations = ScmIntegrations.fromConfig(
      new ConfigReader({
        integrations: {
          gitlab: [
            {
              host: 'gitlab.example.com',
              apiBaseUrl: 'https://gitlab.example.com/api/v4',
            },
          ],
        },
      }),
    );

    const strictProcessor = new PlaceholderProcessor({
      resolvers: { yaml: yamlPlaceholderResolver },
      reader,
      integrations: gitlabIntegrations,
      crossRepositoryAccess: 'same-repository',
    });

    await expect(
      strictProcessor.preProcessEntity(
        {
          apiVersion: 'scaffolder.backstage.io/v1beta3',
          kind: 'Template',
          metadata: { name: 'example-template' },
          spec: {
            parameters: {
              $yaml:
                'https://gitlab.example.com/org-b/shared-templates/-/blob/main/params.yaml',
            },
          },
        } as any,
        {
          type: 'url',
          target:
            'https://gitlab.example.com/org-a/repo-a/-/blob/main/template.yaml',
        },
        () => {},
      ),
    ).rejects.toThrow(
      /Placeholder may only reference files from the same repository/,
    );

    expect(
      () =>
        new PlaceholderProcessor({
          resolvers: {},
          reader,
          integrations: gitlabIntegrations,
          crossRepositoryAccess: 'invalid' as PlaceholderCrossRepositoryAccess,
        }),
    ).toThrow(/Invalid placeholder crossRepositoryAccess/);

    for (const invalidHost of [
      '',
      'bad host.example.com',
      'host.example.com/path',
      'user@host.example.com',
      '*',
      'foo.*.example.com',
      '*.a.*.com',
      '*..example.com',
      'example.com:80:443',
    ]) {
      expect(
        () =>
          new PlaceholderProcessor({
            resolvers: {},
            reader,
            integrations: gitlabIntegrations,
            allow: [{ host: invalidHost }],
          }),
      ).toThrow(/Invalid placeholder allow host/);
    }

    for (const invalidPortHost of [
      'example.com:0',
      'example.com:70000',
      'example.com:abc',
      'example.com:9000-8000',
      'example.com:80-90-100',
    ]) {
      expect(
        () =>
          new PlaceholderProcessor({
            resolvers: {},
            reader,
            integrations: gitlabIntegrations,
            allow: [{ host: invalidPortHost }],
          }),
      ).toThrow(/Port(?: range)? is not valid/);
    }

    for (const invalidPath of [
      'relative/path',
      '/a/../b',
      '/a/%2e%2e/b',
      '/a?query=1',
      '/a#frag',
      '/a\\b',
    ]) {
      expect(
        () =>
          new PlaceholderProcessor({
            resolvers: {},
            reader,
            integrations: gitlabIntegrations,
            allow: [{ host: 'example.com', paths: [invalidPath] }],
          }),
      ).toThrow(/Invalid placeholder allow path/);
    }

    for (const invalidKey of ['', '$yaml']) {
      expect(
        () =>
          new PlaceholderProcessor({
            resolvers: {},
            reader,
            integrations: gitlabIntegrations,
            allow: [{ host: 'example.com', keys: [invalidKey] }],
          }),
      ).toThrow(/Invalid placeholder allow key/);
    }
  });

  it('supports allow rules with sources, keys, wildcards, ports, omitted paths, and Azure 3-dialect attribution', async () => {
    const mixedIntegrations = ScmIntegrations.fromConfig(
      new ConfigReader({
        integrations: {
          azure: [
            { host: 'dev.azure.com' },
            { host: 'org.visualstudio.com' },
            { host: 'azs.example.com' },
            { host: 'azs.example.com:8443' },
          ],
          gitlab: [
            {
              host: 'sub.trusted.example.com:8443',
              apiBaseUrl: 'https://sub.trusted.example.com:8443/api/v4',
            },
            {
              host: 'sub.trusted.example.com',
              apiBaseUrl: 'https://sub.trusted.example.com/api/v4',
            },
            {
              host: 'trusted.example.com:8443',
              apiBaseUrl: 'https://trusted.example.com:8443/api/v4',
            },
            {
              host: 'evil-trusted.example.com:8443',
              apiBaseUrl: 'https://evil-trusted.example.com:8443/api/v4',
            },
            {
              host: 'range.example.com:9001',
              apiBaseUrl: 'https://range.example.com:9001/api/v4',
            },
          ],
        },
      }),
    );

    const processor = new PlaceholderProcessor({
      resolvers: {
        yaml: yamlPlaceholderResolver,
        text: textPlaceholderResolver,
      },
      reader,
      integrations: mixedIntegrations,
      allow: [
        {
          host: '*.trusted.example.com:8443',
          paths: ['/shared/'],
          sources: [{ host: 'github.com', paths: ['/trusted-org/'] }],
          keys: ['yaml'],
        },
        {
          host: 'range.example.com:8000-9000',
        },
        {
          host: 'implicit-https.example.com:443',
        },
        {
          host: 'implicit-http.example.com:80',
        },
        {
          host: 'dev.azure.com',
          paths: ['/org/_git/shared-proj', '/org/proj/_git/other-shared'],
        },
        {
          host: 'org.visualstudio.com',
          paths: ['/proj/_git/legacy-shared'],
        },
        {
          host: 'azs.example.com',
        },
      ],
    });

    reader.readUrl.mockResolvedValue({
      buffer: jest.fn().mockResolvedValue(Buffer.from('ok', 'utf-8')),
    });

    const allowedCases = [
      [
        'https://github.com/trusted-org/repo/blob/main/catalog-info.yaml',
        'yaml',
        'https://sub.trusted.example.com:8443/shared/params.yaml',
      ],
      [
        'https://github.com/any-org/repo/blob/main/catalog-info.yaml',
        'text',
        'https://range.example.com:8080/any/path/file.txt',
      ],
      [
        'https://github.com/any-org/repo/blob/main/catalog-info.yaml',
        'text',
        'https://implicit-https.example.com/file.txt',
      ],
      [
        'https://github.com/any-org/repo/blob/main/catalog-info.yaml',
        'text',
        'http://implicit-http.example.com/file.txt',
      ],
      [
        'https://github.com/any-org/repo/blob/main/catalog-info.yaml',
        'text',
        'https://dev.azure.com/org/shared-proj/_git/shared-proj?path=%2Fshared.txt&version=GBmain',
      ],
      [
        'https://github.com/any-org/repo/blob/main/catalog-info.yaml',
        'text',
        'https://dev.azure.com/org/proj/_git/other-shared/?path=%2Fshared.txt&version=GBmain',
      ],
      [
        'https://github.com/any-org/repo/blob/main/catalog-info.yaml',
        'text',
        'https://org.visualstudio.com/proj/_git/legacy-shared?path=%2Fshared.txt&version=GBmain',
      ],
      [
        'https://github.com/any-org/repo/blob/main/catalog-info.yaml',
        'text',
        'https://azs.example.com/collection/proj/_git/any-repo?path=%2Fshared.txt&version=GBmain',
      ],
    ] as const;

    for (const [baseTarget, key, targetUrl] of allowedCases) {
      await expect(
        processor.preProcessEntity(
          {
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'Component',
            metadata: { name: 'n' },
            spec: { data: { [`$${key}`]: targetUrl } },
          } as any,
          { type: 'url', target: baseTarget },
          () => {},
        ),
      ).resolves.toEqual({
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Component',
        metadata: { name: 'n' },
        spec: { data: 'ok' },
      });
    }

    expect(reader.readUrl).toHaveBeenCalledTimes(allowedCases.length);

    const rejectedCases = [
      // Wrong key (keys: ['yaml'])
      [
        'https://github.com/trusted-org/repo/blob/main/catalog-info.yaml',
        'text',
        'https://sub.trusted.example.com:8443/shared/params.txt',
      ],
      // Wrong source path
      [
        'https://github.com/other-org/repo/blob/main/catalog-info.yaml',
        'yaml',
        'https://sub.trusted.example.com:8443/shared/params.yaml',
      ],
      // Wrong source host
      [
        'https://gitlab.example.com/trusted-org/repo/-/blob/main/catalog-info.yaml',
        'yaml',
        'https://sub.trusted.example.com:8443/shared/params.yaml',
      ],
      // Bare host does not match *.trusted.example.com
      [
        'https://github.com/trusted-org/repo/blob/main/catalog-info.yaml',
        'yaml',
        'https://trusted.example.com:8443/shared/params.yaml',
      ],
      // Evil suffix does not match *.trusted.example.com
      [
        'https://github.com/trusted-org/repo/blob/main/catalog-info.yaml',
        'yaml',
        'https://evil-trusted.example.com:8443/shared/params.yaml',
      ],
      // Port mismatch (missing :8443 and out-of-range :9001)
      [
        'https://github.com/trusted-org/repo/blob/main/catalog-info.yaml',
        'yaml',
        'https://sub.trusted.example.com/shared/params.yaml',
      ],
      [
        'https://github.com/any-org/repo/blob/main/catalog-info.yaml',
        'text',
        'https://range.example.com:9001/file.txt',
      ],
      // Explicit port rejected when rule omits port
      [
        'https://github.com/any-org/repo/blob/main/catalog-info.yaml',
        'text',
        'https://azs.example.com:8443/collection/proj/_git/any-repo?path=%2Fshared.txt&version=GBmain',
      ],
      // Azure _apis rejected even when host rule omits paths
      [
        'https://github.com/any-org/repo/blob/main/catalog-info.yaml',
        'text',
        'https://azs.example.com/collection/proj/_apis/git/repositories/any-repo/items?path=%2Fsecret.txt&api-version=6.0',
      ],
      // Azure scopePath query HPP traversal rejected
      [
        'https://github.com/any-org/repo/blob/main/catalog-info.yaml',
        'text',
        'https://azs.example.com/collection/proj/_git/any-repo?path=%2Fshared.txt&scopePath=%2Fok&scopePath=%2F..%2Fsecret&version=GBmain',
      ],
    ] as const;

    for (const [baseTarget, key, targetUrl] of rejectedCases) {
      await expect(
        processor.preProcessEntity(
          {
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'Component',
            metadata: { name: 'n' },
            spec: { data: { [`$${key}`]: targetUrl } },
          } as any,
          { type: 'url', target: baseTarget },
          () => {},
        ),
      ).rejects.toThrow(
        /Placeholder may only reference files from the same repository/,
      );
    }

    expect(reader.readUrl).toHaveBeenCalledTimes(allowedCases.length);
  });

  it('evaluates accessPolicies with deny-over-allow, abstention fallback, canonicalized requests, and Azure _apis protection', async () => {
    const azureAndGitlabIntegrations = ScmIntegrations.fromConfig(
      new ConfigReader({
        integrations: {
          gitlab: [
            {
              host: 'gitlab.example.com',
              apiBaseUrl: 'https://gitlab.example.com/api/v4',
            },
          ],
          azure: [{ host: 'dev.azure.com' }],
        },
      }),
    );

    const capturedRequests: PlaceholderAccessRequest[] = [];
    const allowPolicy: PlaceholderAccessPolicy = async request => {
      capturedRequests.push(request);
      if (request.resource.includes('/org-b/shared/')) {
        return 'allow';
      }
      return undefined;
    };
    const denyPolicy: PlaceholderAccessPolicy = request => {
      if (request.resource.includes('forbidden')) {
        return 'deny';
      }
      return undefined;
    };

    const entity: Entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: { name: 'policy-entity' },
      spec: {
        data: {
          $text: 'https://GITHUB.COM/org-b/shared/blob/main/my%20file.txt',
        },
      },
    };
    const location = {
      type: 'url',
      target:
        'https://GITLAB.EXAMPLE.COM/org-a/repo-a/-/blob/main/my%20catalog.yaml',
    };

    reader.readUrl.mockResolvedValue({
      buffer: jest.fn().mockResolvedValue(Buffer.from('POLICY_OK', 'utf-8')),
    });

    const allowThenDenyProcessor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations: azureAndGitlabIntegrations,
      accessPolicies: [allowPolicy, denyPolicy],
    });

    await expect(
      allowThenDenyProcessor.preProcessEntity(entity, location, () => {}),
    ).resolves.toEqual({
      ...entity,
      spec: { data: 'POLICY_OK' },
    });

    expect(capturedRequests).toEqual([
      {
        resource: 'https://github.com/org-b/shared/blob/main/my file.txt',
        context:
          'https://gitlab.example.com/org-a/repo-a/-/blob/main/my catalog.yaml',
        location,
        entity,
        key: 'text',
      },
    ]);

    // Deny overrides allow regardless of policy order and even for same-repo reads
    for (const policies of [
      [allowPolicy, denyPolicy],
      [denyPolicy, allowPolicy],
    ]) {
      const processor = new PlaceholderProcessor({
        resolvers: { text: textPlaceholderResolver },
        reader,
        integrations: azureAndGitlabIntegrations,
        accessPolicies: policies,
      });

      await expect(
        processor.preProcessEntity(
          {
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'Component',
            metadata: { name: 'n' },
            spec: {
              data: {
                $text:
                  'https://github.com/org-b/shared/blob/main/forbidden.txt',
              },
            },
          } as any,
          location,
          () => {},
        ),
      ).rejects.toThrow(
        /Placeholder is not authorized to reference this resource/,
      );

      await expect(
        processor.preProcessEntity(
          {
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'Component',
            metadata: { name: 'n' },
            spec: {
              data: {
                $text:
                  'https://gitlab.example.com/org-a/repo-a/-/blob/main/forbidden.txt',
              },
            },
          } as any,
          location,
          () => {},
        ),
      ).rejects.toThrow(
        /Placeholder is not authorized to reference this resource/,
      );
    }

    // Abstaining policy falls back to allow / crossRepositoryAccess / same-repo
    const fallbackProcessor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations: azureAndGitlabIntegrations,
      crossRepositoryAccess: 'same-integration',
      accessPolicies: [() => undefined],
    });

    await expect(
      fallbackProcessor.preProcessEntity(
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Component',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text: 'https://gitlab.example.com/org-b/other/blob/main/ok.txt',
            },
          },
        } as any,
        location,
        () => {},
      ),
    ).resolves.toMatchObject({ spec: { data: 'POLICY_OK' } });

    await expect(
      fallbackProcessor.preProcessEntity(
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Component',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text: 'https://github.com/org-b/other/blob/main/blocked.txt',
            },
          },
        } as any,
        location,
        () => {},
      ),
    ).rejects.toThrow(
      /Placeholder may only reference files from the same repository/,
    );

    // Azure _apis is rejected even when a policy returns 'allow'
    const blanketAllowProcessor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations: azureAndGitlabIntegrations,
      accessPolicies: [() => 'allow'],
    });

    await expect(
      blanketAllowProcessor.preProcessEntity(
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Component',
          metadata: { name: 'n' },
          spec: {
            data: {
              $text:
                'https://dev.azure.com/org/proj/_apis/git/repositories/victim/items?path=%2Fsecret.txt&api-version=6.0',
            },
          },
        } as any,
        location,
        () => {},
      ),
    ).rejects.toThrow(
      /Placeholder may only reference files from the same repository/,
    );
  });
});

describe('yamlPlaceholderResolver', () => {
  const read: jest.MockedFunction<PlaceholderResolverRead> = jest.fn();
  const params: PlaceholderResolverParams = {
    key: 'a',
    value: './file.yaml',
    baseUrl: 'https://github.com/backstage/backstage/a/b/catalog-info.yaml',
    read,
    resolveUrl: (url, base) => integrations.resolveUrl({ url, base }),
    emit: () => {},
  };

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('parses valid yaml', async () => {
    read.mockResolvedValue(Buffer.from('foo:\n  - bar: 7', 'utf-8'));
    await expect(yamlPlaceholderResolver(params)).resolves.toEqual({
      foo: [{ bar: 7 }],
    });
  });

  it('rejects invalid yaml', async () => {
    read.mockResolvedValue(Buffer.from('a: 1\n----\n', 'utf-8'));
    await expect(yamlPlaceholderResolver(params)).rejects.toThrow(
      /Placeholder \$a found an error in the data at .\/file.yaml, YAMLParseError: Implicit map keys need to be followed by map values at line 2, column 1:\s+a: 1/,
    );
  });

  it('rejects multi-document yaml', async () => {
    read.mockResolvedValue(Buffer.from('foo: 1\n---\nbar: 2\n', 'utf-8'));
    await expect(yamlPlaceholderResolver(params)).rejects.toThrow(
      'Placeholder $a expected to find exactly one document of data at ./file.yaml, found 2',
    );
  });

  it('parses valid json', async () => {
    read.mockResolvedValue(
      Buffer.from(JSON.stringify({ a: ['b', 7] }), 'utf-8'),
    );
    await expect(yamlPlaceholderResolver(params)).resolves.toEqual({
      a: ['b', 7],
    });
  });
});

describe('jsonPlaceholderResolver', () => {
  const read: jest.MockedFunction<PlaceholderResolverRead> = jest.fn();
  const params: PlaceholderResolverParams = {
    key: 'a',
    value: './file.json',
    baseUrl: 'https://github.com/backstage/backstage/a/b/catalog-info.yaml',
    read,
    resolveUrl: (url, base) => integrations.resolveUrl({ url, base }),
    emit: () => {},
  };

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('parses valid json', async () => {
    read.mockResolvedValue(
      Buffer.from(JSON.stringify({ a: ['b', 7] }), 'utf-8'),
    );
    await expect(jsonPlaceholderResolver(params)).resolves.toEqual({
      a: ['b', 7],
    });
  });

  it('rejects invalid json', async () => {
    read.mockResolvedValue(Buffer.from('}', 'utf-8'));
    await expect(jsonPlaceholderResolver(params)).rejects.toThrow(
      'Placeholder $a failed to parse JSON data at ./file.json',
    );
  });
});
