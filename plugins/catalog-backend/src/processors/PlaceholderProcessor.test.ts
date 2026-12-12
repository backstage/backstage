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
  PlaceholderResolver,
  PlaceholderResolverParams,
  PlaceholderResolverRead,
} from '@backstage/plugin-catalog-node';
import {
  jsonPlaceholderResolver,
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

  it('forwards the abort signal to URL reads', async () => {
    reader.readUrl.mockResolvedValue({
      buffer: jest.fn().mockResolvedValue(Buffer.from('TEXT', 'utf-8')),
    });
    const processor = new PlaceholderProcessor({
      resolvers: { text: textPlaceholderResolver },
      reader,
      integrations,
    });
    const controller = new AbortController();

    await expect(
      processor.preProcessEntity(
        {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n' },
          spec: { data: { $text: 'http://example.com/file.txt' } },
        },
        { type: 'url', target: 'http://example.com/catalog-info.yaml' },
        () => {},
        { type: 'url', target: 'http://example.com/catalog-info.yaml' },
        { get: async () => undefined, set: async () => {} },
        controller.signal,
      ),
    ).resolves.toMatchObject({ spec: { data: 'TEXT' } });

    expect(reader.readUrl).toHaveBeenCalledWith('http://example.com/file.txt', {
      signal: controller.signal,
    });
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
