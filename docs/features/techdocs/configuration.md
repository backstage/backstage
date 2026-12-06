---
id: configuration
title: TechDocs Configuration Options
description: Reference documentation for configuring TechDocs using app-config.yaml
---

Using the `app-config.yaml` in the Backstage app, you can configure TechDocs using several options. This page serves as a reference to all the available configuration options for TechDocs.

## Generator Configuration

`techdocs.generator` is used to configure how documentation sites are generated. Unless noted otherwise, these settings apply to every [documentation engine](./engines.md).

### Default Engine

`techdocs.generator.defaultEngine`

(Optional) The [documentation engine](./engines.md) used for entities without a `backstage.io/techdocs-engine` annotation. Must be an engine with a registered generator, such as `mkdocs` (built in) or `zensical` (from the [Zensical module](./engines-zensical.md)). Defaults to `mkdocs`.

**Example:**

```yaml
techdocs:
  generator:
    defaultEngine: 'zensical'
```

### Run In

`techdocs.generator.runIn`

**Options:** `'docker'` or `'local'`

This determines how to run the generator - whether to spin up the techdocs-container docker image or to run mkdocs locally (assuming all the dependencies are taken care of).

You want to change this to `'local'` if you are running Backstage using your own custom Docker setup and want to avoid running into Docker in Docker situation. [Read more here](https://backstage.io/docs/features/techdocs/getting-started/#disabling-docker-in-docker-situation-optional).

**Example:**

```yaml
techdocs:
  generator:
    runIn: 'docker'
```

### Docker Image

`techdocs.generator.dockerImage`

(Optional) This can be used to control the docker image used during documentation generation. This can be useful if you want to use MkDocs plugins or other packages that are not included in the default techdocs-container (spotify/techdocs).

**Note:** This setting is only used when `techdocs.generator.runIn` is set to `'docker'`, and only for the MkDocs engine. Zensical builds use `techdocs.generator.zensical.dockerImage`, see [Zensical Engine](./engines-zensical.md#docker-image).

**Example:**

```yaml
techdocs:
  generator:
    runIn: 'docker'
    dockerImage: 'spotify/techdocs'
```

### Pull Image

`techdocs.generator.pullImage`

(Optional) This can be used to disable pulling the latest docker image by default. This can be useful when you are using a custom `techdocs.generator.dockerImage` and you have a custom docker login requirement. For example, you need to login to AWS ECR to pull the docker image.

**Note:** Disabling this requires the docker image was pulled by other means before running the techdocs generator.

**Example:**

```yaml
techdocs:
  generator:
    runIn: 'docker'
    dockerImage: 'custom-registry/techdocs'
    pullImage: false
```

### Pull Options

`techdocs.generator.pullOptions`

(Optional) This can be used to pass auth options when pulling the docker image. This is useful when `techdocs.generator.dockerImage` is set and `techdocs.generator.pullImage` is `true` (or unset, which uses the default pull behavior) and the image is hosted in a private registry.

You can set `authconfig` to provide registry credentials. For supported fields and more examples, see the [Dockerode docs for pulling from private repos](https://github.com/apocas/dockerode?tab=readme-ov-file#pull-from-private-repos).

**Example:**

```yaml
techdocs:
  generator:
    runIn: 'docker'
    dockerImage: 'custom-registry/techdocs'
    pullImage: true
    pullOptions:
      authconfig:
        username: ${REGISTRY_USERNAME}
        password: ${REGISTRY_PASSWORD}
        serveraddress: 'https://index.docker.io/v1'
```

### MkDocs Configuration

Settings under `techdocs.generator.mkdocs` configure the MkDocs engine. The `legacyCopyReadmeMdToIndexMd` and `dangerouslyAllow*` settings also apply to Zensical builds, see [Zensical Engine](./engines-zensical.md#other-settings).

#### Omit TechDocs Core Plugin

`techdocs.generator.mkdocs.omitTechdocsCorePlugin`

(Optional) This can be used to disable automatic addition of techdocs-core plugin to the mkdocs.yaml files. Defaults to `false`, which means that the techdocs-core plugin is always added to the mkdocs file.

**Example:**

```yaml
techdocs:
  generator:
    mkdocs:
      omitTechdocsCorePlugin: false
```

#### Legacy Copy README to Index

`techdocs.generator.mkdocs.legacyCopyReadmeMdToIndexMd`

(Optional and not recommended) Configures the techdocs generator to attempt to ensure an index.md exists falling back to using `<docs-dir>/README.md` or `README.md` in case a default `<docs-dir>/index.md` is not provided.

**Note:** <https://www.mkdocs.org/user-guide/configuration/#edit_uri> behavior will be broken in these scenarios.

**Example:**

```yaml
techdocs:
  generator:
    mkdocs:
      legacyCopyReadmeMdToIndexMd: false
```

#### Disable external fonts

`techdocs.generator.mkdocs.disableExternalFonts`

(Optional) Use this when the generator cannot reach the internet (for example air-gapped or restricted networks). MkDocs Material otherwise tries to download the Roboto font from Google during generation.

When `true`, TechDocs patches each `mkdocs.yml` during generation: if no `theme` section exists it adds `name: material` and `font: false`; if a `theme` exists but `font` is omitted, it sets `font: false`; if `font` is already set in the file, your value is left unchanged.

**Example:**

```yaml
techdocs:
  generator:
    mkdocs:
      disableExternalFonts: true
```

Alternatively, configure `mkdocs.yml` manually:

```yaml
theme:
  name: material
  font: false
```

**Note:** When using `theme.font` in `mkdocs.yml`, `theme.name: material` is required. If `font` is already set in the file, app-config patching does not override it; it only adds `font: false` when `font` was not configured.

#### Default Plugins

`techdocs.generator.mkdocs.defaultPlugins`

(Optional) Configures the default plugins which should be added automatically to every mkdocs.yaml file. This simplifies the usage as e.g. styling plugins can be added once for all.

Make sure that the defined plugins are installed locally / in the Docker image. By default, only the techdocs-core plugin will be added (except if `omitTechdocsCorePlugin: true`).

**Example:**

```yaml
techdocs:
  generator:
    mkdocs:
      defaultPlugins: ['techdocs-core']
```

#### Dangerously Allow Additional Keys

`techdocs.generator.mkdocs.dangerouslyAllowAdditionalKeys`

(Optional) By default, TechDocs validates `mkdocs.yml` against a built-in allow list of supported top-level keys. This option explicitly allows the listed additional keys, such as the `hooks` key which some MkDocs plugins require, without failing or stripping them. Use with caution: allowed keys are passed through without validation.

**Example:**

```yaml
techdocs:
  generator:
    mkdocs:
      dangerouslyAllowAdditionalKeys: ['hooks']
```

When running `techdocs-cli generate` directly, the same behavior is available via the `--dangerouslyAllowAdditionalKeys` CLI flag, since the CLI does not currently read this option from a config file.

#### Permitted MkDocs Plugins

TechDocs validates MkDocs plugin declarations in `mkdocs.yml` during documentation generation. By default, it permits `techdocs-core`, `search`, `material/search`, `redirects`, `group`, and `material/group`. Other plugins are removed before the build runs, and a warning is logged.

If your documentation requires another plugin, you can extend the permitted set using `dangerouslyAllowAdditionalPlugins`. Only allow plugins that have been audited for use in your environment, including every configuration option that documentation authors can supply. MkDocs plugins run as part of documentation generation and may, for example, make outbound requests or execute code.

**Example:**

```yaml
techdocs:
  generator:
    mkdocs:
      dangerouslyAllowAdditionalPlugins:
        - my-custom-plugin
        - another-plugin
```

Plugins listed in `defaultPlugins` are also automatically permitted and carry the same trust considerations. When using the TechDocs CLI, use `--defaultPlugin` to both add and permit a plugin.

#### Permitted Markdown Extensions

TechDocs also validates the `markdown_extensions` entries in `mkdocs.yml` during documentation generation. By default, it permits the extensions that are built into the `markdown` package (usable with either their short name like `admonition`, or the full module path like `markdown.extensions.admonition`), the `pymdownx.*` family of extensions, and the rendering extensions that ship with the official TechDocs build images. Other extensions are removed before the build runs, and a warning is logged.

If your documentation requires another extension, for example one from a custom build image, you can extend the permitted set using `dangerouslyAllowAdditionalExtensions`. Only allow extensions that have been audited for use in your environment, including every configuration option that documentation authors can supply. Some markdown extensions load files or execute code as part of documentation generation.

**Example:**

```yaml
techdocs:
  generator:
    mkdocs:
      dangerouslyAllowAdditionalExtensions:
        - markdown_inline_mermaid
```

When running `techdocs-cli generate` directly, the same behavior is available via the `--dangerouslyAllowAdditionalExtensions` CLI flag, since the CLI does not currently read this option from a config file.

### Source storage

`techdocs.generator.preserveSources`

(Optional) Preserves source Markdown files alongside the generated HTML
output. When enabled, the documentation source directory is copied into a
`_sources/` directory in TechDocs storage and served through the existing
static docs API. This works with every documentation engine.

This is useful for Model Context Protocol (MCP) tools and other AI
integrations that consume documentation. Markdown uses fewer tokens and
produces better results than converted HTML when used as input to large
language models.

:::note

Source storage is experimental. The layout of `_sources/` and the format of
`manifest.json` may change in future releases.

:::

**Configuration:**

```yaml
techdocs:
  generator:
    preserveSources:
      mode: enabled # disabled (default), allowed, or enabled
      excludes: # optional, glob patterns to exclude from _sources/
        - '*.png'
        - '*.jpg'
      additionalFiles: # optional, files from the repository to include
        - README.md
        - CONTRIBUTING.md
      engineExcludes: false # optional, defaults to true, see below
```

#### Choosing who can enable source storage

The `mode` option decides which entities get their sources stored, and
whether the `backstage.io/techdocs-source-storage` entity annotation has any
effect:

- `disabled` (default): sources are never stored. The annotation is ignored.
- `allowed`: sources are stored only for entities that opt in with
  `backstage.io/techdocs-source-storage: enabled`.
- `enabled`: sources are stored for all entities, except those that opt out
  with `backstage.io/techdocs-source-storage: disabled`.

See
[Well-known Annotations](../software-catalog/well-known-annotations.md#backstageiotechdocs-source-storage)
for details on the annotation.

When you change any `preserveSources` setting, TechDocs rebuilds the affected
sites the next time they are requested, even if their documentation hasn't
changed. Turning source storage off removes the stored `_sources/` directory,
except with the local and OpenStack Swift publishers, which don't remove
previously published files.

#### What gets stored

Source storage copies the docs directory that your documentation engine
reads pages from. For MkDocs and Zensical, this is `docs_dir` in `mkdocs.yml`.
The following files are always excluded, whichever engine you use:

- Hidden files and directories whose names start with a dot, such as `.env` or
  `.git/`.
- `node_modules/`, `__pycache__/`, and `*.pyc` files.
- Symbolic links. If the docs directory is a symbolic link, or is inside one,
  no sources are stored. Additional files reached through a symbolic link are
  skipped.

Files that your engine leaves out of the generated site are also left out of
`_sources/`, so `_sources/` never holds more than the site does. For MkDocs
and Zensical, these are the `templates/` directory at the root of the docs
directory and the files matched by the `exclude_docs` option in `mkdocs.yml`.
Engines that don't report which files they leave out only get the exclusions
listed above.

The `exclude_docs` patterns follow gitignore rules, so a negated pattern can't
bring back a file inside an excluded directory. MkDocs and Zensical can still
publish such a file, but it's not stored in `_sources/`.

TechDocs currently removes the `draft_docs` option from `mkdocs.yml` before
building, so draft pages are built into the site and stored in `_sources/`
like any other page.

:::caution

Set `engineExcludes: false` to store these files anyway. Pages that you've
hidden from the generated site, for example with `exclude_docs`, are then
stored in `_sources/` and served through the static docs API.

:::

Use `excludes` to leave out more files. Patterns are
[glob patterns](https://github.com/isaacs/minimatch#readme) matched against
paths relative to the documentation root: the directory that the
`backstage.io/techdocs-ref` annotation points to, which contains `mkdocs.yml`.
A pattern without a slash, such as `*.png` or `build`, matches a file or
directory name at any depth. A leading slash anchors a pattern to the
documentation root, so `/README.md` matches only the `README.md` in that
directory.

:::note

If `docs_dir` in `mkdocs.yml` is the documentation root (for example
`docs_dir: .`), sources are not stored and a warning is logged. The root can
contain files that are not documentation, so move your Markdown into a
subdirectory to use source storage.

:::

#### Additional files

Use `additionalFiles` to store files from outside the docs directory. Paths
are relative to the documentation root, and files keep their relative path in
`_sources/`. Only regular files are supported, and excluded files are skipped.
By default, `README.md` is included if it exists.

Setting `additionalFiles` replaces the default list. To turn off the default
`README.md` without adding other files, add `/README.md` to `excludes`:

```yaml
techdocs:
  generator:
    preserveSources:
      mode: enabled
      excludes:
        - /README.md
```

:::caution[Why `mkdocs.yml` is not included by default]

Source storage is designed to capture documentation content, not build
configuration. The `mkdocs.yml` file can contain plugin configurations,
environment variable references, or custom hook paths that may expose
internal details about your infrastructure.

If your use case requires storing `mkdocs.yml` alongside the source files,
add it to `additionalFiles`:

```yaml
techdocs:
  generator:
    preserveSources:
      mode: enabled
      additionalFiles:
        - README.md
        - mkdocs.yml
```

This applies to any file added through `additionalFiles`. By including files
explicitly, you accept responsibility for reviewing their contents and
ensuring they do not expose sensitive information.

:::

When using the TechDocs CLI, use the `--include-sources`,
`--source-excludes`, and `--source-additional-files` flags instead. See the
[CLI documentation](./cli.md) for details.

#### Structure for tool authors

When source storage is enabled, the `_sources/` directory in TechDocs
storage has the following structure:

```
_sources/
  manifest.json
  docs/
    index.md
    getting-started.md
    guides/
      setup.md
  README.md
```

`manifest.json` contains a machine-readable index of all stored source
files:

```json
{
  "generatedAt": 1722700000000,
  "engine": "mkdocs",
  "docsDir": "docs",
  "etag": "3a7bd3e2360a3d29eea436fcfb7e44c735d117c4",
  "files": [
    "README.md",
    "docs/getting-started.md",
    "docs/guides/setup.md",
    "docs/index.md"
  ]
}
```

- `generatedAt`: Unix timestamp, in milliseconds, of when the sources were
  stored.
- `engine`: the documentation engine that generated the site, when known.
- `docsDir`: the docs directory, relative to the documentation root.
- `etag`: the etag of the documentation source, such as a commit SHA, when
  known.
- `files`: sorted list of all source file paths relative to `_sources/`,
  using forward slashes.

MCP servers and other tools can fetch `manifest.json` through the
existing static docs API to discover available sources without
directory listing. Site metadata such as `site_name` and
`site_description` is available separately in `techdocs_metadata.json`.

## Builder Configuration

`techdocs.builder`

**Options:** `'local'` or `'external'`

Using the default build strategy:

- If builder is set to `'local'` and you open a TechDocs page, techdocs-backend will try to generate the docs, publish to storage and show the generated docs afterwards. This is the **"Basic"** setup of the TechDocs Architecture.
- If builder is set to `'external'` (or anything other than `'local'`), techdocs-backend will only fetch the docs and will NOT try to generate and publish. In this case, we assume that docs are being built by an external process (e.g. in the CI/CD pipeline of the repository). This is the **"Recommended"** setup of the architecture.

**Note:** Custom build strategies may alter this behaviour.

[Read more about the "Basic" and "Recommended" setups](https://backstage.io/docs/features/techdocs/architecture)  
[Read more about build strategies](https://backstage.io/docs/features/techdocs/concepts#techdocs-build-strategy)

**Example:**

```yaml
techdocs:
  builder: 'local'
```

## Publisher Configuration

`techdocs.publisher`

This is used to configure the storage option, whether you want to use the local filesystem to store generated docs or you want to use external storage providers like Google Cloud Storage, AWS S3, etc.

### Publisher Type

`techdocs.publisher.type`

This determines where generated documentation files are stored.

**Options:**

- `'local'` - techdocs-backend will create a 'static' directory at its root to store generated documentation files
- `'googleGcs'` - techdocs-backend will use a Google Cloud Storage Bucket
- `'awsS3'` - techdocs-backend will use an Amazon Web Service (AWS) S3 bucket
- `'azureBlobStorage'` - techdocs-backend will use Azure Blob Storage

**Example:**

```yaml
techdocs:
  publisher:
    type: 'local'
```

### Local Storage

`techdocs.publisher.local`

This is used to configure the local storage option.

Optional when `techdocs.publisher.type` is set to `'local'`.

#### Publish Directory

`techdocs.publisher.local.publishDirectory`

(Optional) This specifies where the generated documentation is stored.

**Example:**

```yaml
techdocs:
  publisher:
    type: 'local'
    local:
      publishDirectory: '/path/to/local/directory'
```

### Google Cloud Storage

`techdocs.publisher.googleGcs`

This is used to configure the Google Cloud Storage option.

Required when `techdocs.publisher.type` is set to `'googleGcs'`. Skip otherwise.

#### Bucket Name

`techdocs.publisher.googleGcs.bucketName`

(Required) The Cloud Storage Bucket Name

**Example:**

```yaml
techdocs:
  publisher:
    type: 'googleGcs'
    googleGcs:
      bucketName: 'techdocs-storage'
```

#### Bucket Root Path

`techdocs.publisher.googleGcs.bucketRootPath`

(Optional) The Location in storage bucket to save files. If not set, the default location will be the root of the storage bucket.

**Example:**

```yaml
techdocs:
  publisher:
    type: 'googleGcs'
    googleGcs:
      bucketName: 'techdocs-storage'
      bucketRootPath: '/docs'
```

#### Credentials

`techdocs.publisher.googleGcs.credentials`

(Optional) An API key required to write to a storage bucket.
If missing `GOOGLE_APPLICATION_CREDENTIALS` environment variable will be used. <https://cloud.google.com/docs/authentication/production>

**Example:**

```yaml
techdocs:
  publisher:
    type: 'googleGcs'
    googleGcs:
      bucketName: 'techdocs-storage'
      credentials:
        $file: '/path/to/google_application_credentials.json'
```

### AWS S3

`techdocs.publisher.awsS3`

This is used to configure the AWS S3 option.

Required when `techdocs.publisher.type` is set to `'awsS3'`. Skip otherwise.

#### Bucket Name

`techdocs.publisher.awsS3.bucketName`

(Required) The AWS S3 Bucket Name

**Example:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
```

#### Bucket Root Path

`techdocs.publisher.awsS3.bucketRootPath`

(Optional) The Location in storage bucket to save files. If not set, the default location will be the root of the storage bucket.

**Example:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      bucketRootPath: '/documentation'
```

#### Account ID

`techdocs.publisher.awsS3.accountId`

The AWS account ID where the storage bucket is located. Credentials for the account ID must be configured in the `aws` app config section. See the [integration-aws-node package](https://www.npmjs.com/package/@backstage/integration-aws-node) for details on how to configure credentials in the `aws` app config section.

If account ID is not set and no credentials are set, environment variables or AWS config file will be used to authenticate.

<https://www.npmjs.com/package/@aws-sdk/credential-provider-node>
<https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/setting-credentials-node.html>

**Example:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      accountId: ${TECHDOCS_AWSS3_ACCOUNT_ID}
```

#### Credentials

`techdocs.publisher.awsS3.credentials`

(Optional) AWS credentials to use to write to the storage bucket. This configuration section is now **deprecated**. Configuring the account ID is now preferred, with credentials in the `aws` app config section.

If credentials are not set and no account ID is set, environment variables or AWS config file will be used to authenticate.

<https://www.npmjs.com/package/@aws-sdk/credential-provider-node>
<https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/setting-credentials-node.html>

**Example:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      credentials:
        accessKeyId: ${TECHDOCS_AWSS3_ACCESS_KEY_ID_CREDENTIAL}
        secretAccessKey: ${TECHDOCS_AWSS3_SECRET_ACCESS_KEY_CREDENTIAL}
```

#### Region

`techdocs.publisher.awsS3.region`

(Optional) The AWS Region of the bucket.
If not set, `AWS_REGION` environment variable or AWS config file will be used.

<https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/setting-region.html>

**Example:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      region: ${AWS_REGION}
```

#### Endpoint

`techdocs.publisher.awsS3.endpoint`

(Optional) The Endpoint URI to send requests to.
If not set, the default endpoint is built from the configured region.

<https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/clients/client-s3/interfaces/s3clientconfig.html#endpoint>

**Example:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      endpoint: ${AWS_ENDPOINT}
```

#### HTTPS Proxy

`techdocs.publisher.awsS3.httpsProxy`

(Optional) The HTTPS proxy to use for S3 Requests. Defaults to using no proxy. This allows docs to be published and read from behind a proxy.

**Example:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      httpsProxy: ${HTTPS_PROXY}
```

#### S3 Force Path Style

`techdocs.publisher.awsS3.s3ForcePathStyle`

(Optional) Whether to use path style URLs when communicating with S3. Defaults to `false`. This allows providers like LocalStack, Minio and Wasabi (and possibly others) to be used to host tech docs.

**Example:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      s3ForcePathStyle: true
```

#### Server Side Encryption

`techdocs.publisher.awsS3.sse`

(Optional) AWS Server Side Encryption. Defaults to undefined. If not set, encrypted buckets will fail to publish.

<https://docs.aws.amazon.com/AmazonS3/latest/userguide/specifying-s3-encryption.html>

**Options:** `'aws:kms'` or `'AES256'`

**Example:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      sse: 'aws:kms'
```

### Azure Blob Storage

`techdocs.publisher.azureBlobStorage`

Required when `techdocs.publisher.type` is set to `'azureBlobStorage'`. Skip otherwise.

#### Container Name

`techdocs.publisher.azureBlobStorage.containerName`

(Required) Azure Blob Storage Container Name

**Example:**

```yaml
techdocs:
  publisher:
    type: 'azureBlobStorage'
    azureBlobStorage:
      containerName: 'techdocs-storage'
```

#### Connection String

`techdocs.publisher.azureBlobStorage.connectionString`

(Optional) Azure blob storage connection string. Can be useful for local testing through azurite. Defaults to undefined. If provided, takes higher priority, and `techdocs.publisher.azureBlobStorage.credentials` will become irrelevant.

**Example:**

```yaml
techdocs:
  publisher:
    type: 'azureBlobStorage'
    azureBlobStorage:
      containerName: 'techdocs-storage'
      connectionString: 'DefaultEndpointsProtocol=https;AccountName=...'
```

#### Credentials

`techdocs.publisher.azureBlobStorage.credentials`

(Required) An account name to write to a storage blob container.

<https://docs.microsoft.com/en-us/rest/api/storageservices/authorize-with-shared-key>

(Optional) An account key is required to write to a storage container. If missing, `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` environment variables will be used.

<https://docs.microsoft.com/en-us/azure/storage/common/storage-auth?toc=/azure/storage/blobs/toc.json>

**Example:**

```yaml
techdocs:
  publisher:
    type: 'azureBlobStorage'
    azureBlobStorage:
      containerName: 'techdocs-storage'
      credentials:
        accountName: ${TECHDOCS_AZURE_BLOB_STORAGE_ACCOUNT_NAME}
        accountKey: ${TECHDOCS_AZURE_BLOB_STORAGE_ACCOUNT_KEY}
```

## Legacy Case Sensitive Triplet Paths

`techdocs.legacyUseCaseSensitiveTripletPaths`

(Optional and not recommended) Prior to version [0.x.y] of TechDocs, docs sites could only be accessed over paths with case-sensitive entity triplets e.g. (namespace/Kind/name). If you are upgrading from an older version of TechDocs and are unable to perform the necessary migration of files in your external storage, you can set this value to `true` to temporarily revert to the old, case-sensitive entity triplet behavior.

**Example:**

```yaml
techdocs:
  legacyUseCaseSensitiveTripletPaths: false
```

## Cache Configuration

`techdocs.cache`

(Optional) `techdocs.cache` is only recommended when you've configured an external `techdocs.publisher.type` above. Also requires `backend.cache` to be configured with a valid cache store. Configure `techdocs.cache.ttl` to enable caching of techdocs assets.

### TTL

`techdocs.cache.ttl`

Represents the number of milliseconds a statically built asset should stay cached. Cache invalidation is handled automatically by the frontend, which compares the build times in cached metadata vs. canonical storage, allowing long TTLs (e.g. 1 month/year).

**Example:**

```yaml
techdocs:
  cache:
    ttl: 3600000
```

### Read Timeout

`techdocs.cache.readTimeout`

(Optional) The time (in milliseconds) that the TechDocs backend will wait for a cache service to respond before continuing on as though the cached object was not found (e.g. when the cache service is unavailable). The default value is 1000.

**Example:**

```yaml
techdocs:
  cache:
    ttl: 3600000
    readTimeout: 500
```
