# @backstage/plugin-api-docs-module-protoc-gen-doc

> [!CAUTION]
> This package is deprecated and will not get any more releases. It has been removed from the Backstage repository.

This package contains ApiDefinitionWidgets for the following projects:

- [grpc-docs](https://github.com/gendocu-com/grpc-docs)

## Why it's deprecated

The package only wraps [grpc-docs](https://github.com/gendocu-com/grpc-docs), which has not been updated since February 2023 and was built for React 16. `grpc-docs` also installs a dependency from `git.gendocu.com`. The certificate of that server expired in December 2025, so new installations fail.

## What to do instead

Remove the package from your app, along with `grpcDocsApiWidget` from your `apiDocsConfigRef`. There is no direct replacement, but these are some alternatives:

- Set the type of the API to `grpc` and use your `.proto` file as the definition. The API docs plugin shows its source without any extra package.
- Look for a gRPC plugin in the [plugin directory](https://backstage.io/plugins).

If you can't remove the package yet, get the missing dependency from npm instead. With Yarn, add this to the `package.json` in the root of your project, and run `yarn install`:

```json
"resolutions": {
  "GendocuPublicApis": "npm:gendocu-public-apis@^1.0.0"
}
```

## Setup

```sh
# From your Backstage root directory
yarn --cwd packages/app add @backstage/plugin-api-docs-module-protoc-gen-doc
```

## Add the GrpcDocsApiWidget to your apis

Add the widget to your `apiDocsConfigRef`.

```ts
import { grpcDocsApiWidget } from '@backstage/plugin-api-docs-module-protoc-gen-doc';
// packages/app/apis.ts
export const apis: AnyApiFactory[] = [
  createApiFactory({
    api: apiDocsConfigRef,
    deps: {},
    factory: () => {
      // load the default widgets
      const definitionWidgets = defaultDefinitionWidgets();
      // add the grpc-docs api widget to the definition widgets
      definitionWidgets.push(grpcDocsApiWidget);
      return {
        getApiDefinitionWidget: (apiEntity: ApiEntity) => {
          // find the widget for the type of api entity
          return definitionWidgets.find(d => d.type === apiEntity.spec.type);
        },
      };
    },
  }),
];
```

### Set the type in your api entities

This widget will render the generated `protoc-gen-doc` descriptors with the `grpc-docs` package. For this make sure you use the `grpc-docs` as the type in the API catalog file.

```yaml
apiVersion: backstage.io/v1alpha1
kind: API
metadata:
  name: hello-world
  description: Hello World example for gRPC
spec:
  type: grpc-docs
  lifecycle: deprecated
  owner: foo
  definition:
    $text: https://fetch-my-json.com/awesome-resource.json
```
