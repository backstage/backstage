> For the complete documentation index, see [llms.txt](/llms.txt)

# Generate a client from your OpenAPI spec

> Documentation on how to create a client for a given OpenAPI spec

## How to generate a client with `repo-tools package schema openapi generate client`?

### Prerequisites

1. Set your OpenAPI file's `info.title` to your pluginID like so,

```yaml
info:
  # your pluginId
  title: catalog
```

2. Find or create a new plugin to house your new generated client. Currently, we do not support generating an entirely new plugin and instead just generate client files.

3. Add the generated directories to your root `.prettierignore` file:

```text
**/src/schema/openapi/generated/**
```

Generated code is not formatted with Prettier, so it stays exactly as the generator emits it. Generation still applies ESLint automatic fixes to it. Without this entry, running Prettier across your repository rewrites the generated files, and they no longer match what the generator produces.

### Generating your client

1. Run `yarn backstage-repo-tools package schema openapi generate --client-package <directory>`. This will create a new folder in `<directory>/src/schema/openapi/generated` to house the generated content.
2. You should not need to import anything from subfolders of the `src/schema/openapi/generated` parent folder, everything you should require will be accessible from the `src/schema/openapi/generated/index.ts` file. Of note,
3. `DefaultApiClient` - this is the client that you can use to access your specific spec.
4. Any request or response types - these will be available from the index and should match the names in your spec.

### Request cancellation

Every generated client method accepts an optional `signal` in its request options. Pass a caller-owned `AbortSignal` to cancel an individual request without affecting other calls made through the same client:

```ts
const controller = new AbortController();
const request = client.getEntityByUid(
  { path: { uid } },
  { token, signal: controller.signal },
);

controller.abort();
await request;
```

With the default fetch transport, `controller.abort()` causes the request to reject with an `AbortError`. A caller that needs a timeout can pass a new `AbortSignal.timeout(10_000)` for each call.
