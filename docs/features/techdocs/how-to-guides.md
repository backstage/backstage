---
id: how-to-guides
title: TechDocs How-To guides
sidebar_label: How-To guides
description: TechDocs How-To guides related to TechDocs
---

::::info
This documentation is written for the new frontend system, which is the default
in new Backstage apps. If your Backstage app still uses the old frontend system,
read the [old frontend system version of this guide](./how-to-guides--old.md)
instead.
::::

## How to migrate from TechDocs Basic to Recommended deployment approach?

The main difference between TechDocs Basic and Recommended deployment approach
is where the docs are generated and stored. In Basic or the out-of-the-box
setup, docs are generated and stored at the server running your Backstage
instance. But the recommended setup is to generate docs on CI/CD and store the
generated sites to an external storage (e.g. AWS S3 or GCS). TechDocs in your
Backstage instance should turn into read-only mode. Read more details and the
benefits in the [TechDocs Architecture](architecture.md).

Here are the steps needed to switch from the Basic to Recommended setup -

### 1. Prepare a cloud storage

Choose a cloud storage provider like AWS, Google Cloud or Microsoft Azure.
Follow the detailed instructions for
[using cloud storage](using-cloud-storage.md) in TechDocs.

### 2. Publish to storage from CI/CD

Start publishing your TechDocs sites from the CI/CD workflow of each repository
containing the source markdown files. Read the detailed instructions for
[configuring CI/CD](configuring-ci-cd.md).

### 3. Switch TechDocs to read-only mode

In your Backstage instance's `app-config.yaml`, set `techdocs.builder` from
`'local'` to `'external'`. By doing this, TechDocs will not try to generate
docs. Look at [TechDocs configuration](configuration.md) for reference.

## How to understand techdocs-ref annotation values

If TechDocs is configured to generate docs, it will first download source files
based on the value of the `backstage.io/techdocs-ref` annotation defined in the
Entity's `catalog-info.yaml` file. This is also called the
[Prepare](./concepts.md#techdocs-preparer) step.

We strongly recommend that the `backstage.io/techdocs-ref` annotation in each
documented catalog entity's `catalog-info.yaml` be set to `dir:.` in almost all
situations. This is because TechDocs is aligned with the "docs like code"
philosophy, whereby documentation should be authored and managed alongside the
source code of the underlying software itself.

When you see `dir:.`, you can translate it to mean:

- That the documentation source code lives in the same location as the
  `catalog-info.yaml` file.
- That, in particular, the `mkdocs.yml` file is a sibling of `catalog-info.yaml`
  (meaning, it is in the same directory)
- And that all of the source content of the documentation would be available if
  one were to download the directory containing those two files (as well as all
  sub-directories).

The directory tree of the entity would look something like this:

```text
├── catalog-info.yaml
├── mkdocs.yml
└── docs
    └── index.md
```

If, for example, you wanted to keep a lean root directory, you could place your
`mkdocs.yml` file in a subdirectory and update the `backstage.io/techdocs-ref`
annotation value accordingly, e.g. to `dir:./sub-folder`:

```text
├── catalog-info.yaml
└── sub-folder
    ├── mkdocs.yml
    └── docs
        └── index.md
```

In rare situations where your TechDocs source content is managed and stored in a
location completely separate from your `catalog-info.yaml`, you can instead
specify a URL location reference, the exact value of which will vary based on
the source code hosting provider. Notice that instead of the `dir:` prefix, the
`url:` prefix is used instead. For example:

- **GitHub**: `url:https://githubhost.com/org/repo/tree/<branch_name>`
- **GitLab**: `url:https://gitlabhost.com/org/repo`
- **Bitbucket**: `url:https://bitbuckethost.com/project/repo/src/<branch_name>`
- **Azure**: `url:https://azurehost.com/organization/project/_git/repository`

Note, just as it's possible to specify a subdirectory with the `dir:` prefix,
you can also provide a path to a non-root directory inside the repository which
contains the `mkdocs.yml` file and `docs/` directory. It is important that it is
suffixed with a '/' in order for relative path resolution to work consistently.

e.g.
`url:https://github.com/backstage/backstage/tree/master/plugins/techdocs-backend/examples/documented-component/`

### Why is URL Reader faster than a git clone?

URL Reader uses the source code hosting provider to download a zip or tarball of
the repository. The archive does not have any git history attached to it. Also
it is a compressed file. Hence the file size is significantly smaller than how
much data git clone has to transfer.

## How to customize the TechDocs home page?

TechDocs uses a composability pattern similar to the Search and Catalog plugins
in Backstage. The default TechDocs home page provides a table experience
similar to the one provided by the Catalog plugin. TechDocs also comes with
an alternative grid based layout and panel layout.

Customization of the TechDocs home page in the new frontend system is done by
overriding the `page:techdocs` extension. The TechDocs home page is a standard
page extension created using `PageBlueprint`, which means you can override it
just like any other page extension.

The simplest approach is to use the `plugin.withOverrides` method to provide a
replacement page extension. Since the TechDocs page extension has the ID
`page:techdocs`, you can override it by creating a new page extension under the
`techdocs` plugin namespace:

```tsx title="packages/app/src/techdocs/TechDocsHomePage.tsx"
import { PageBlueprint } from '@backstage/frontend-plugin-api';
import techdocsPlugin from '@backstage/plugin-techdocs/alpha';

export default techdocsPlugin.withOverrides({
  extensions: [
    PageBlueprint.make({
      params: {
        path: '/docs',
        routeRef: techdocsPlugin.routes.root,
        loader: async () => {
          const { CustomTechDocsHome } = await import('./CustomTechDocsHome');
          return <CustomTechDocsHome />;
        },
      },
    }),
  ],
});
```

Then install the overridden plugin in your app:

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import techdocsPlugin from './techdocs/TechDocsHomePage';

const app = createApp({
  features: [techdocsPlugin],
});

export default app.createRoot();
```

You can also use the `.override(...)` method on the original extension if you
want to customize the existing page without fully replacing it. For more details
on extension overrides and the different override patterns available, see the
[extension overrides](../../frontend-system/architecture/25-extension-overrides.md) documentation.

## How to customize the TechDocs reader page?

The TechDocs reader page can be configured through `app-config.yaml`. For
example, you can disable the in-context search, the header, or the feedback link:

```yaml title="app-config.yaml"
app:
  extensions:
    - page:techdocs/reader:
        config:
          withoutSearch: true
```

```yaml title="app-config.yaml"
app:
  extensions:
    - page:techdocs/reader:
        config:
          withoutHeader: true
```

```yaml title="app-config.yaml"
app:
  extensions:
    - page:techdocs/reader:
        config:
          withoutFeedbackLink: true
```

The `withoutFeedbackLink` option is also available on the entity content page:

```yaml title="app-config.yaml"
app:
  extensions:
    - entity-content:techdocs:
        config:
          withoutFeedbackLink: true
```

For more advanced customization of the reader page, you can override the page
extension. See the [extension overrides](../../frontend-system/architecture/25-extension-overrides.md) documentation for details.

## How to implement your own TechDocs APIs

The TechDocs plugin provides implementations of two primary APIs by default: the
[TechDocsStorageApi](https://github.com/backstage/backstage/blob/55114cfeb7045e3e5eeeaf67546b58964f4adcc7/plugins/techdocs/src/api.ts#L33),
which is responsible for talking to TechDocs storage to fetch files to render,
and
[TechDocsApi](https://github.com/backstage/backstage/blob/55114cfeb7045e3e5eeeaf67546b58964f4adcc7/plugins/techdocs/src/api.ts#L49),
which is responsible for talking to techdocs-backend.

There may be occasions where you need to implement these two APIs yourself, to
customize them to your own needs. The purpose of this guide is to walk you
through how to do that in two steps.

1. Implement the `TechDocsStorageApi` and `TechDocsApi` interfaces according to
   your needs.

```typescript
export class TechDocsCustomStorageApi implements TechDocsStorageApi {
  // your implementation
}

export class TechDocsCustomApiClient implements TechDocsApi {
  // your implementation
}
```

2. Override the default API extensions by creating custom API extensions using
   `createApiExtension` from `@backstage/frontend-plugin-api`, and install them
   in your app. See the [Utility APIs](../../frontend-system/utility-apis/01-index.md) documentation for details on how to create and install custom API extensions.

## How to add the documentation setup to your software templates

[Software Templates](https://backstage.io/docs/features/software-templates/)
in Backstage is a tool that can help your users to create new components out of
already configured templates. It comes with a set of default templates to use,
but you can also
[add your own templates](https://backstage.io/docs/features/software-templates/adding-templates).

If you have your own templates set up, we highly recommend that you include the
required setup for TechDocs in those templates. When creating a new component,
your users will then get a TechDocs site up and running automatically, ready for
them to start writing technical documentation.

The purpose of this how-to guide is to walk you through how to add the required
configuration and some default markdown files to your new template. You can use
the
[react-ssr-template](https://github.com/backstage/software-templates/tree/main/scaffolder-templates/react-ssr-template)
as a reference when walking through the steps.

Prerequisites:

- An existing software template including a `template.yaml` together with a
  skeleton folder including at least a `catalog-info.yaml`.

1. Update your component's entity description by adding the following lines to
   the `catalog-info.yaml` in your skeleton folder.

```yaml
annotations:
  backstage.io/techdocs-ref: dir:.
```

The
[`backstage.io/techdocs-ref` annotation](../software-catalog/well-known-annotations.md#backstageiotechdocs-ref)
is used by TechDocs to download the documentation source files for generating an
entity's TechDocs site.

2. Create an `mkdocs.yml` file in the root of your skeleton folder with the
   following content:

```yaml
site_name: ${{values.component_id}}
site_description: ${{values.description}}

nav:
  - Introduction: index.md

plugins:
  - techdocs-core
```

3. Create a `/docs` folder in the skeleton folder with at least an `index.md`
   file in it.

The `docs/index.md` can for example have the following content:

```markdown
# ${{ values.component_id }}

${{ values.description }}

## Getting started

Start writing your documentation by adding more markdown (.md) files to this
folder (/docs) or replace the content in this file.
```

:::note

The values of `site_name`, `component_id` and `site_description` depends
on how you have configured your `template.yaml`.

:::

Done! You now have support for TechDocs in your own software template!

### Disable external fonts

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

#### Using techdocs-cli in CI/CD

When generating TechDocs sites in CI/CD workflows using `techdocs-cli`, you can
use the `--disableExternalFonts` flag:

```bash
techdocs-cli generate --disableExternalFonts
```

This will automatically patch the `mkdocs.yml` file during the generation
process, just like the `app-config.yaml` option does for local generation.

## How to enable iframes in TechDocs

TechDocs uses the [DOMPurify](https://github.com/cure53/DOMPurify) library to
sanitize HTML and prevent XSS attacks.

It's possible to allow some iframes based on a list of allowed hosts. To do
this, add the allowed hosts in the `techdocs.sanitizer.allowedIframeHosts`
configuration of your `app-config.yaml`.

For example:

```yaml
techdocs:
  sanitizer:
    allowedIframeHosts:
      - drive.google.com
```

This way, all iframes where the host in the src attribute is in the
`sanitizer.allowedIframeHosts` list will be displayed.

## How to enable custom elements in TechDocs

TechDocs uses the [DOMPurify](https://github.com/cure53/DOMPurify) library to
sanitize HTML and prevent XSS attacks.

It's possible to allow custom elements based on a list of allowed patterns. To do
this, add the allowed elements and attributes in the `techdocs.sanitizer.allowedCustomElementTagNameRegExp`
and `allowedCustomElementAttributeNameRegExp` configuration of your `app-config.yaml`.

For example:

```yaml
techdocs:
  sanitizer:
    allowedCustomElementTagNameRegExp: '^backstage-',
    allowedCustomElementAttributeNameRegExp: 'attribute1|attribute2',
```

This way, custom element like `<backstage-element attribute1="value"></backstage-element>` will be allowed in the result HTML.

## How to allow additional URI protocols in TechDocs

TechDocs uses the [DOMPurify](https://github.com/cure53/DOMPurify) library to
sanitize HTML and prevent XSS attacks.

It's possible to allow additional URI protocols based on a list of protocols. To do
this, add the allowed protocols in the `techdocs.sanitizer.additionalAllowedURIProtocols`
and `additionalAllowedURIProtocols` configuration of your `app-config.yaml`.

For example:

```yaml
techdocs:
  sanitizer:
    additionalAllowedURIProtocols: ["vscode"],
```

This way, links like `<a href="vscode://settings/">VSCode Settings<a>` will be allowed in the result HTML

## How to render PlantUML diagram in TechDocs

PlantUML allows you to create diagrams from plain text language. Each diagram description begins with the keyword - (@startXYZ and @endXYZ, depending on the kind of diagram). For UML Diagrams, Keywords @startuml & @enduml should be used. Further details for all types of diagrams can be found at [PlantUML Language Reference Guide](https://plantuml.com/guide).

### UML Diagram Details:-

#### Embedded PlantUML Diagram Example

Here, the markdown file itself contains the diagram description.

````md
```plantuml
@startuml
title Login Sequence
    ComponentA->ComponentB: Login Request
    note right of ComponentB: ComponentB logs message
    ComponentB->ComponentA: Login Response
@enduml
```
````

#### Referenced PlantUML Diagram Example

Here, the markdown file refers to another file (`*.puml` or `*.pu`) which contains the diagram description.

````md
```plantuml
!include umldiagram.puml
```
````

Note: To refer external diagram files, we need to include the diagrams directory in the path. Please refer [`Dockerfile`](https://github.com/backstage/techdocs-container/blob/main/Dockerfile) for details.

## How to add Mermaid support in TechDocs

There are a few options for adding Mermaid support in TechDocs: using [Kroki](https://kroki.io) or [markdown-inline-mermaid](https://github.com/johanneswuerbach/markdown-inline-mermaid) to generate the diagrams at build time, or the [`backstage-plugin-techdocs-addon-mermaid`](https://github.com/johanneswuerbach/backstage-plugin-techdocs-addon-mermaid) plugin to generate the diagram in the browser. We currently use `backstage-plugin-techdocs-addon-mermaid` plugin for the [Mermaid example on the Demo site](https://demo.backstage.io/docs/default/component/backstage-demo/examples/mermaid/).

### Using Kroki

To add `Mermaid` support in TechDocs, you can use [`kroki`](https://kroki.io)
that creates diagrams from Textual descriptions. It is a single rendering
gateway for all popular diagrams-as-a-code tools. It supports an enormous number
of diagram types.

1. **Create and Publish Docker image:** Create the Docker image from the
   following `Dockerfile` and publish it to DockerHub.

```docker
FROM python:3.10-alpine

RUN apk update && apk --no-cache add gcc musl-dev openjdk11-jdk curl graphviz ttf-dejavu fontconfig

RUN pip install --upgrade pip && pip install mkdocs-techdocs-core==1.2.0

RUN pip install mkdocs-kroki-plugin

ENTRYPOINT [ "mkdocs" ]
```

Create a repository in your DockerHub and run the below command in the same
folder where your `Dockerfile` is present:

```shell
docker build . -t dockerHub_Username/repositoryName:tagName
```

Once the docker image is ready, push it to DockerHub.

2. **Update app-config.yaml:** So that when your app generates TechDocs, it will
   pull your docker image from DockerHub.

```python
techdocs:
  builder: 'local' # Alternatives - 'external'
  generator:
    runIn: 'docker' # Alternatives - 'local', 'kubernetes'
    dockerImage: dockerHub_Username/repositoryName:tagName
    pullImage: true
  publisher:
    type: 'local' # Alternatives - 'googleGcs' or 'awsS3'. Read documentation for using alternatives.
```

3. **Add the `kroki` plugin in `mkdocs.yml`:**

```yml
plugins:
  - techdocs-core
  - kroki
```

:::note

You will very likely want to set a `kroki` `ServerURL` configuration in your
`mkdocs.yml` as well. The default value is the publicly hosted `kroki.io`. If
you have sensitive information in your organization's diagrams, you should set
up a [server of your own](https://docs.kroki.io/kroki/setup/install/) and use it
instead. Check out [mkdocs-kroki-plugin config](https://github.com/AVATEAM-IT-SYSTEMHAUS/mkdocs-kroki-plugin#config)
for more plugin configuration details.

:::

4. **Add mermaid code into TechDocs:**

````md
```kroki-mermaid
sequenceDiagram
GitLab->>Kroki: Request rendering
Kroki->>Mermaid: Request rendering
Mermaid-->>Kroki: Image
Kroki-->>GitLab: Image
```
````

Done! Now you have a support of the following diagrams along with mermaid:

- `PlantUML`
- `BlockDiag`
- `BPMN`
- `ByteField`
- `SeqDiag`
- `ActDiag`
- `NwDiag`
- `PacketDiag`
- `RackDiag`
- `C4 with PlantUML`
- `Ditaa`
- `Erd`
- `Excalidraw`
- `GraphViz`
- `Nomnoml`
- `Pikchr`
- `Svgbob`
- `UMlet`
- `Vega`
- `Vega-Lite`
- `WaveDrom`

### Using `markdown-inline-mermaid`

To use `markdown-inline-mermaid` to generate your Mermaid diagrams in TechDocs you'll need to do the following:

1. In your Dockerfile you will need to make sure you install `markdown-inline-mermaid` and its dependencies, you will also need to install the `@mermaid-js/mermaid-cli`:

   ```dockerfile title="Dockerfile"
   RUN apt-get install -y chromium
   RUN pip3 install mkdocs-techdocs-core markdown-inline-mermaid
   RUN npm install -g @mermaid-js/mermaid-cli
   ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
   ```

2. Now in your `mkdocs.yml` file you will need to add the following section (this is at the root level like `plugins` which you should already have):

   ```yaml title="mkdocs.yml"
   markdown_extensions:
     - markdown_inline_mermaid
   ```

   `markdown_inline_mermaid` is not part of the default set of permitted
   markdown extensions, so it also needs to be allowed using
   `dangerouslyAllowAdditionalExtensions`, or
   `--dangerouslyAllowAdditionalExtensions` when running
   `techdocs-cli generate`. See
   [the configuration reference](./configuration.md) for details.

3. With this in place you can now add Mermaid diagrams in your Markdown files like this:

   ````md
   ```mermaid
   sequenceDiagram
   Alice->>John: Hello John, how are you?
   John-->>Alice: Great!
   Alice-)John: See you later!
   ```
   ````

### Using the `backstage-plugin-techdocs-addon-mermaid` plugin

Please follow the [Getting Started](https://github.com/johanneswuerbach/backstage-plugin-techdocs-addon-mermaid?tab=readme-ov-file#getting-started) instructions in the plugin's README.

## How to implement a hybrid build strategy

One limitation of the [Recommended deployment](./architecture.md#recommended-deployment) is that
the experience for users requires modifying their CI/CD process to publish
their TechDocs. For some users, this may be unnecessary, and provides a barrier
to entry for onboarding users to Backstage. However, a purely local TechDocs
build restricts TechDocs creators to using the tooling provided in Backstage,
as well as the plugins and features provided in the Backstage-included `mkdocs`
installation.

To accommodate both of these use-cases, users can implement a custom [Build Strategy](./concepts.md#techdocs-build-strategy)
with logic to encode which TechDocs should be built locally, and which will be
built externally.

To achieve this hybrid build model:

1. In your Backstage instance's `app-config.yaml`, set `techdocs.builder` to
   `'local'`. This ensures that Backstage will build docs for users who want the
   'out-of-the-box' experience.
2. Configure external storage of TechDocs as normal for a production deployment.
   This allows Backstage to publish documentation to your storage, as well as
   allowing other users to publish documentation from their CI/CD pipelines.
3. Create a custom build strategy, that implements the `DocsBuildStrategy` interface,
   and which implements your custom logic for determining whether to build docs for
   a given entity.
   For example, to only build docs when an entity has the `company.com/techdocs-builder`
   annotation set to `'local'`:

   ```typescript
   export class AnnotationBasedBuildStrategy {
     private readonly config: Config;

     constructor(config: Config) {
       this.config = config;
     }

     async shouldBuild(_: Entity): Promise<boolean> {
       return (
         this.entity.metadata?.annotations?.['company.com/techdocs-builder'] ===
         'local'
       );
     }
   }
   ```

4. Pass an instance of this Build Strategy as the `docsBuildStrategy` parameter of the
   TechDocs backend `createRouter` method.

Users should now be able to choose to have their documentation built and published by
the TechDocs backend by adding the `company.com/techdocs-builder` annotation to their
entity. If the value of this annotation is `'local'`, the TechDocs backend will build
and publish the documentation for them. If the value of the `company.com/techdocs-builder`
annotation is anything other than `'local'`, the user is responsible for publishing
documentation to the appropriate location in the TechDocs external storage.

### Hybrid build strategy using the Backend System

To setup a hybrid build strategy using the Backend System you'll follow the same steps as above but for Step 4 you will need to do the following:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

import { createBackendModule } from '@backstage/backend-plugin-api';
import {
  DocsBuildStrategy,
  techdocsBuildsExtensionPoint,
} from '@backstage/plugin-techdocs-node';

const techdocsCustomBuildStrategy = createBackendModule({
  pluginId: 'techdocs',
  moduleId: 'customBuildStrategy',
  register(env) {
    env.registerInit({
      deps: {
        techdocs: techdocsBuildsExtensionPoint,
      },
      async init({ techdocs }) {
        const docsBuildStrategy: DocsBuildStrategy = {
          shouldBuild: async params =>
            params.entity.metadata?.annotations?.[
              'demo.backstage.io/techdocs-builder'
            ] === 'local',
        };

        techdocs.setBuildStrategy(docsBuildStrategy);
      },
    });
  },
});

// Other plugins...

/* highlight-add-start */
backend.add(import('@backstage/plugin-techdocs-backend'));
backend.add(techdocsCustomBuildStrategy);
/* highlight-add-end */

backend.start();
```

:::note

You may need to add the `@backstage/plugin-techdocs-node` package to your backend `package.json` if it's not been imported already.

:::

## How to run TechDocs builds as Kubernetes Jobs

When Backstage runs in Kubernetes, the `'docker'` generator needs a Docker daemon in the Backstage pod, and the `'local'` generator needs MkDocs installed in the Backstage image. With `techdocs.generator.runIn` set to `'kubernetes'`, each build instead runs the techdocs-container image as a Kubernetes Job.

Backstage and the build Jobs share a PersistentVolumeClaim. Backstage prepares the documentation source under `backend.workingDirectory` on that volume, the Job mounts the same directories and runs MkDocs, and Backstage streams the Job's logs and publishes the generated site as usual.

:::tip

If you deploy Backstage with the [Backstage Helm chart](https://github.com/backstage/charts/tree/main/charts/backstage), set `techdocs.kubernetesRunner.enabled` instead of following these steps. The chart creates the volume and permissions, and configures Backstage for you.

:::

To run TechDocs builds as Kubernetes Jobs:

1. Create a PersistentVolumeClaim in the namespace the build Jobs will run in, usually the Backstage namespace. Its access mode decides where build Jobs can run:

   - `ReadWriteMany`, such as Amazon EFS, Google Filestore, Azure Files or NFS: build Jobs can run on any node.
   - `ReadWriteOnce` with node-local storage, such as local-path: Kubernetes schedules Backstage and the build Jobs on the volume's node.
   - `ReadWriteOnce` with network block storage, such as Amazon EBS: set `nodeAffinity` to `'required'` in step 4, and run a single Backstage replica.

   The Backstage process must be able to create directories on the volume. Block storage volumes start out owned by `root`, so set the Backstage pod's `securityContext.fsGroup` to the group of the Backstage user. NFS servers ignore `fsGroup`, so the export itself must be writable by that user, which `root_squash` exports often aren't.

2. Mount the PersistentVolumeClaim in the Backstage container. Each Backstage instance needs its own directory on the volume, so expose the pod name to Backstage, and create the directory with an init container that runs as the Backstage user. Other plugins check that `backend.workingDirectory` exists when Backstage starts, so Backstage can't create it itself. Also expose the node name, so build Jobs can be scheduled next to Backstage:

   ```yaml
   initContainers:
     - name: create-working-directory
       image: busybox
       command: ['sh', '-c', 'mkdir -p /var/backstage/work/$POD_NAME']
       env:
         - name: POD_NAME
           valueFrom:
             fieldRef:
               fieldPath: metadata.name
       securityContext:
         runAsUser: 1000
         runAsGroup: 1000
       volumeMounts:
         - name: techdocs-work
           mountPath: /var/backstage/work
   containers:
     - name: backstage
       env:
         - name: POD_NAME
           valueFrom:
             fieldRef:
               fieldPath: metadata.name
         - name: NODE_NAME
           valueFrom:
             fieldRef:
               fieldPath: spec.nodeName
       volumeMounts:
         - name: techdocs-work
           mountPath: /var/backstage/work
   volumes:
     - name: techdocs-work
       persistentVolumeClaim:
         claimName: techdocs-work
   ```

3. Allow the Backstage service account to manage Jobs and read their logs in that namespace:

   ```yaml
   apiVersion: rbac.authorization.k8s.io/v1
   kind: Role
   metadata:
     name: backstage-techdocs-runner
   rules:
     - apiGroups: ['batch']
       resources: ['jobs']
       verbs: ['create', 'get', 'delete']
     - apiGroups: ['']
       resources: ['pods']
       verbs: ['list']
     - apiGroups: ['']
       resources: ['pods/log']
       verbs: ['get']
   ```

   Bind the Role to the service account with a RoleBinding. Before its first build, Backstage checks these permissions and lists any that are missing.

   Kubernetes RBAC can't limit these permissions to TechDocs Jobs, so Backstage can create and delete any Job in the namespace. Backstage only deletes Jobs it created.

4. Configure TechDocs in your `app-config.yaml` file:

   ```yaml
   backend:
     workingDirectory: /var/backstage/work/${POD_NAME}
   techdocs:
     builder: 'local'
     generator:
       runIn: 'kubernetes'
       kubernetes:
         namespace: backstage
         volumeClaimName: techdocs-work
         workRoot: /var/backstage/work
         nodeName: ${NODE_NAME}
   ```

   For the other options, such as build timeouts, resources and image pull Secrets, see the [Kubernetes configuration reference](./configuration.md#kubernetes).

Build pods don't receive a service account token, use the `RuntimeDefault` seccomp profile, can't escalate privileges, and drop all Linux capabilities. They run as the same user and group as the Backstage process, so Backstage can read and clean up the generated files. These settings meet the `restricted` [Pod Security Standard](https://kubernetes.io/docs/concepts/security/pod-security-standards/), unless Backstage runs as `root` or the build runs as the image's default user. In those cases, a namespace that enforces the `restricted` standard rejects the build pod.

Kubernetes deletes finished build Jobs after `ttlSecondsAfterFinished`. Failed Jobs are kept until then too, so you can inspect them with `kubectl describe`. Jobs that Backstage stops itself, for example after an image pull error, are deleted right away. Each Backstage instance marks its `backend.workingDirectory` as in use while it runs. If an instance stops during a build, for example because its node failed, its files stay on the shared volume. When the instance restarts, it removes anything in its directory that's older than the new Backstage process, so treat that directory as scratch space. If the instance doesn't come back, another instance removes its directory about 10 minutes after it stopped. Backstage never removes directories on the volume that no Backstage instance has marked.

If a build fails, the error shown in TechDocs usually points to the cause:

| Error                                                                 | Cause                                                                                                                                                                                                                                                                                                              |
| :-------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Missing Kubernetes permissions in namespace ...`                     | The Role from step 3 is missing, or isn't bound to the Backstage service account in that namespace.                                                                                                                                                                                                                |
| `backend.workingDirectory ... must be a directory directly under ...` | `backend.workingDirectory` must be its own directory directly under `workRoot` for each Backstage instance, such as `/var/backstage/work/${POD_NAME}`.                                                                                                                                                             |
| `backend.workingDirectory ... must exist before Backstage starts`     | The init container from step 2 is missing, or created a different directory.                                                                                                                                                                                                                                       |
| `... is not on the shared volume mounted at ...`                      | `backend.workingDirectory` isn't under `workRoot`.                                                                                                                                                                                                                                                                 |
| `Kubernetes job ... could not start: ImagePullBackOff`                | The build image can't be pulled. Check `techdocs.generator.dockerImage` and `imagePullSecrets`.                                                                                                                                                                                                                    |
| `Kubernetes job ... failed: DeadlineExceeded`                         | The build took longer than `activeDeadlineSeconds`. If the error says the pod never started, it includes the scheduling reason. For other causes, such as a `Multi-Attach` volume error, check the pod's events. If no pod was created, check the Job's events for Pod Security Admission or ResourceQuota errors. |
| `Missing required config value at ...`                                | A required option is missing, such as `backend.workingDirectory` or one of the `techdocs.generator.kubernetes` options. Backstage checks these at startup.                                                                                                                                                         |

## How to use other mkdocs plugins?

The default plugin [mkdocs-techdocs-core](https://github.com/backstage/mkdocs-techdocs-core) provides a set of plugins that can be viewed as the minimum required plugins to enable TechDocs. Your organization might have needs beyond the core set though, here is the recommended way to enable other plugins.

### Install the plugin

#### With CI generation

If you generate the HTML files in CI using `@techdocs/cli`, you need to install the desired mkdocs plugin in the runtime where the cli is being executed. This might be e.g. a docker image or a Jenkins node. Use the `--no-docker` flag with the cli to pick up the plugin you just installed.

#### With local generation

Create a new Docker image that extends [spotify/techdocs](https://github.com/backstage/techdocs-container), roughly:

```Dockerfile
FROM spotify/techdocs:<version>

pip install <the_plugin_you_want>
...
```

Then publish the image and use it in your config under the `techdocs.generator.dockerImage` [key](https://github.com/backstage/techdocs-container).

### Specify the plugin in the mkdocs config

To use the plugin, it has to be listed in the `mkdocs.yaml` file. You can either add the plugin to your applicable files, or specify defaults.

TechDocs validates MkDocs plugin declarations and permits a small built-in set by default. If your plugin is not in that set, explicitly allow it using `techdocs.generator.mkdocs.dangerouslyAllowAdditionalPlugins` in your app-config.

To also make the plugin available by default for all your TechDocs components, add it to `techdocs.generator.mkdocs.defaultPlugins` or use the `--defaultPlugin` CLI option. Plugins listed in `defaultPlugins` are automatically permitted, so you do not need to list them in both places.

See the [Permitted MkDocs Plugins](./configuration.md#permitted-mkdocs-plugins) configuration reference for more details.

## Reference another components TechDocs

In systems where you might have multiple entities for example a System with a Website and an API, when served from a Monorepo you might want to keep the TechDocs in one location in the repository.

In this case you can add the `backstage.io/techdocs-entity` annotation and point to the owners `entityRef` and use its TechDocs. This allows the Subcomponents to read the parents docs, filling the TechDocs link on the `AboutCard` element and the Techdocs tab

```yaml
apiVersion: backstage.io/v1alpha1
kind: System
metadata:
  name: example
  namespace: default
  title: Example
  description: This is the parent entity
  annotations:
    backstage.io/techdocs-ref: dir:.

---
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: example-platform
  title: Example Application Platform
  namespace: default
  description: This is the child entity
  annotations:
    backstage.io/techdocs-entity: system:default/example
```

### Deep linking into TechDocs

The `backstage.io/techdocs-entity-path` annotation can be use to deep link into a specific page within the components TechDocs.
This can be used in conjunction with `backstage.io/techdocs-entity` or standalone.

```yaml
apiVersion: backstage.io/v1alpha1
kind: System
metadata:
  name: example
  namespace: default
  title: Example
  description: This is the parent entity
  annotations:
    backstage.io/techdocs-ref: dir:.

---
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: example-platform
  title: Example Application Platform
  namespace: default
  description: This is the child entity
  annotations:
    backstage.io/techdocs-entity: system:default/example
    backstage.io/techdocs-entity-path: /path/to/component/docs
```

## How to resolve broken links from moved or renamed pages in your documentation site

TechDocs supports using the [mkdocs-redirects](https://github.com/mkdocs/mkdocs-redirects/tree/master) plugin to create a redirect map for any TechDocs site. This allows broken links from renamed or moved pages in your site to be redirected to their specified replacement.
TechDocs will notify the user that the page they are trying to access is no longer maintained. Then, they will be redirected. External site redirects are not supported. If an external redirect is provided, the user will instead be redirected to the index page of the documentation site.

## Create download links for static assets

You may want to make files available for download by your users such as PDF
documents, images, or code templates. Download links for files included in your
docs directory can be made by adding `{: download }` after a markdown link.

```markdown
[Link text](https://example.com/foo.jpg){: download }
```

The user's browser will download the file as `download.jpg` when the link is
clicked.

Specify a file name to control the name the file will be given when it is
downloaded:

```markdown
[Link text](https://example.com/foo.jpg){: download="foo.jpg" }
```

## How to restrict access to TechDocs using permissions

By default, TechDocs serves documentation to anyone who can view the entity in the catalog. However, you may want to restrict documentation further — for example, to protect sensitive security runbooks or internal architecture documents from people who can otherwise see the entity.

TechDocs supports the Backstage permission framework through the `techdocs.entity.read` permission. This is an **opt-in** behavior that you enable with an experimental flag, described below.

TechDocs does not enforce any access rules of its own beyond this check — **you decide in your own permission policy what stays open to everyone and what gets locked down**. The sections below show a suggested convention, using a well-known annotation to activate restriction for specific entities, but you are free to base your policy on any entity property (owner, tags, labels, kind, and so on).

This is an all-or-nothing gate per entity. Restricting individual pages within a single documentation site is not supported.

### Understanding how TechDocs permissions work

Which permissions gate documentation depends on whether you have opted in:

- **Without the flag (default)**: documentation is gated by the catalog's `catalog.entity.read` permission. Anyone who can see the entity in the catalog can read its documentation.

- **With the flag enabled**: documentation requires **both** `catalog.entity.read` and `techdocs.entity.read`. A user who can view an entity in the catalog can still be denied its documentation, but a user who cannot view the entity never gets its documentation, whatever your policy returns for `techdocs.entity.read`.

This feature restricts documentation further for users who can see the entity, not the other way around.

:::danger

If your permission policy does not handle `techdocs.entity.read` and falls through to a default `ALLOW`, the flag has no effect on documentation pages and they remain readable by everyone who can see the entity. Write and test your policy before enabling the flag.

:::

:::danger[Documentation must be served through the TechDocs backend]

These checks run in the TechDocs backend, so they only apply to documentation that is fetched through it. Setting `techdocs.storageUrl` to the TechDocs backend endpoint is fine, since those requests are still checked. Pointing it at a location that clients can reach directly, such as a storage bucket or a CDN in front of one, means the frontend fetches documentation from there and no permission check happens at all.

In that case, make sure the storage location enforces equivalent access control of its own. The same applies to any pre-signed or public object storage URLs you hand out.

:::

### Enable permissions

Enable and configure the permission framework first, as described in the
[permissions documentation](../../permissions/writing-a-policy.md). Without it
the TechDocs flag has no effect, and the backend logs a warning on startup and
keeps relying on `catalog.entity.read` to control access:

```yaml
techdocs:
  experimentalTechdocsPermissions: true
```

The flag is experimental and defaults to `false` so that existing deployments are unaffected. It gives you time to upgrade your packages and update your permission policy before switching over. Once adoption is widespread this behavior will become the default, at which point the flag will be removed.

### Restrict only specific documentation

You usually don't want to lock down _all_ documentation — only a subset, such as
security runbooks or sensitive architecture documents. TechDocs exports a
well-known annotation, `backstage.io/techdocs-visibility`, that entity owners can
add to mark their documentation as restricted:

```yaml title="catalog-info.yaml"
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: incident-response-runbook
  annotations:
    backstage.io/techdocs-visibility: restricted
spec:
  type: documentation
  owner: security-team
```

Your permission policy can then read this annotation and restrict access to
entity owners only, while leaving all other documentation open by default:

```typescript
import { TECHDOCS_VISIBILITY_ANNOTATION } from '@backstage/plugin-techdocs-common';
import { techdocsEntityReadPermission } from '@backstage/plugin-techdocs-common/alpha';
import {
  AuthorizeResult,
  PolicyDecision,
  isPermission,
} from '@backstage/plugin-permission-common';
import {
  catalogConditions,
  createCatalogConditionalDecision,
} from '@backstage/plugin-catalog-backend/alpha';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';

class MyPermissionPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (isPermission(request.permission, techdocsEntityReadPermission)) {
      return createCatalogConditionalDecision(request.permission, {
        anyOf: [
          // Documentation without the annotation stays open to everyone.
          {
            not: catalogConditions.hasAnnotation({
              annotation: TECHDOCS_VISIBILITY_ANNOTATION,
              value: 'restricted',
            }),
          },
          // Restricted documentation is only readable by entity owners.
          catalogConditions.isEntityOwner({
            claims: user?.info.ownershipEntityRefs ?? [],
          }),
        ],
      });
    }

    return { result: AuthorizeResult.ALLOW };
  }
}
```

With this policy, documentation stays open by default, and only entities marked
with `backstage.io/techdocs-visibility: restricted` are limited to their owners.
The annotation is only a signal — the permission policy is what enforces access,
so you remain free to define what "restricted" means for your organization.

### Search results

The TechDocs search collator follows the same flag. With it enabled, indexed
documentation is filtered against `techdocs.entity.read` rather than
`catalog.entity.read`, so hiding an entity's documentation also removes it from
search results and keeps titles and content snippets from leaking.

Unlike documentation pages, search results are only checked against
`techdocs.entity.read`. If you hide entities with `catalog.entity.read`, make
sure your policy also denies `techdocs.entity.read` for them.

Both permissions use the `catalog-entity` resource type and documents are
filtered at query time, so there is no need to rebuild the search index when you
switch the flag.

### Performance

Loading a single documentation page triggers many asset requests. To avoid
authorizing each of them, both entity lookups and `techdocs.entity.read`
decisions are cached for each user and entity for a few seconds, so a change to
your permission policy can take up to that long to apply.
