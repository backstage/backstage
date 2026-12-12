---
id: yeoman
title: Yeoman
description: Run Yeoman generators in Backstage Software Templates
---

The `@backstage/plugin-scaffolder-backend-module-yeoman` package adds the
`run:yeoman` action to the Scaffolder backend. The action runs an installed
[Yeoman](https://yeoman.io/) generator against the template workspace, so you
can reuse generators your organization already maintains.

## Installation

Install the package in your backend:

```sh title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-scaffolder-backend-module-yeoman
```

Then add both the Scaffolder and this module to your backend:

```ts title="/packages/backend/src/index.ts"
import { createBackend } from '@backstage/backend-defaults';

const backend = createBackend();

// scaffolder plugin
backend.add(import('@backstage/plugin-scaffolder-backend'));
/* highlight-add-next-line */
backend.add(import('@backstage/plugin-scaffolder-backend-module-yeoman'));

backend.start();
```

## Install a Yeoman generator

The action does not download generators. Each generator you reference has to be
installed already, as a dependency of `packages/backend`:

```json title="/packages/backend/package.json"
"generator-name": "^1.2.3"
```

Alternatively, install it globally in the environment that runs the backend, for
example with `npm install -g generator-name`.

## Inputs

| Name        | Type     | Required | Description                                        |
| :---------- | :------- | :------- | :------------------------------------------------- |
| `namespace` | string   | Yes      | Yeoman generator namespace, for example `node:app` |
| `args`      | string[] | No       | Arguments to pass on to Yeoman for templating      |
| `options`   | object   | No       | Options to pass on to Yeoman for templating        |

The action supports dry runs, so you can exercise it from the template editor
without publishing anything. See
[Dry Run Testing](./dry-run-testing.md) for more detail.

## Use the action

The following template runs a generator, then publishes and registers the
result unless the user asked for a dry run:

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: yeoman-demo
  title: Yeoman Test
  description: Cookiecutter example
spec:
  owner: backstage/techdocs-core
  type: service

  parameters:
    - title: Fill in some steps
      required:
        - name
        - owner
      properties:
        name:
          title: Name
          type: string
          description: Unique name of the component
          ui:autofocus: true
          ui:options:
            rows: 5
        owner:
          title: Owner
          type: string
          description: Owner of the component
          ui:field: OwnerPicker
          ui:options:
            catalogFilter:
              kind: Group
        system:
          title: System
          type: string
          description: System of the component
          ui:field: EntityPicker
          ui:options:
            catalogFilter:
              kind: System
            defaultKind: System

    - title: Choose a location
      required:
        - repoUrl
        - dryRun
      properties:
        repoUrl:
          title: Repository Location
          type: string
          ui:field: RepoUrlPicker
          ui:options:
            allowedHosts:
              - github.com
        dryRun:
          title: Only perform a dry run, don't publish anything
          type: boolean
          default: false

  steps:
    - id: yeoman
      name: Yeoman
      action: run:yeoman
      input:
        namespace: org:codeowners
        options:
          codeowners: '@${{ parameters.owner }}'

    - id: publish
      if: ${{ parameters.dryRun !== true }}
      name: Publish
      action: publish:github
      input:
        allowedHosts:
          - github.com
        description: This is ${{ parameters.name }}
        repoUrl: ${{ parameters.repoUrl }}

    - id: register
      if: ${{ parameters.dryRun !== true }}
      name: Register
      action: catalog:register
      input:
        repoContentsUrl: ${{ steps['publish'].output.repoContentsUrl }}
        catalogInfoPath: '/catalog-info.yaml'

    - name: Results
      if: ${{ parameters.dryRun }}
      action: debug:log
      input:
        listWorkspace: true

  output:
    links:
      - title: Repository
        url: ${{ steps['publish'].output.remoteUrl }}
      - title: Open in catalog
        icon: catalog
        entityRef: ${{ steps['register'].output.entityRef }}
```

You can also visit the `/create/actions` route in your Backstage application to
see the parameters this action accepts once it is installed.
