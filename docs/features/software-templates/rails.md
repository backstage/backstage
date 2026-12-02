---
id: rails
title: Rails
description: Generate Rails applications using Software Templates
---

The `@backstage/plugin-scaffolder-backend-module-rails` module provides the `fetch:rails` action. It downloads a template into the workspace and runs the `rails new` generator on it, so that your templates can create new Rails applications.

## Installation

Install the module in your backend:

```shell title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-scaffolder-backend-module-rails
```

Add the scaffolder plugin and the module to your backend:

```ts title="packages/backend/src/index.ts"
import { createBackend } from '@backstage/backend-defaults';

const backend = createBackend();

backend.add(import('@backstage/plugin-scaffolder-backend'));
backend.add(import('@backstage/plugin-scaffolder-backend-module-rails'));

backend.start();
```

## Prerequisites

The action runs `rails new` on the machine that hosts your backend, so a [Rails](https://github.com/rails/rails#getting-started) installation must be available on the `PATH` of the backend process. If you run Backstage in a container, install Rails in your backend image.

You can use the [Rails.dockerfile](https://github.com/backstage/backstage/blob/master/plugins/scaffolder-backend-module-rails/Rails.dockerfile) in the plugin as a starting point for an image that includes Rails.

## Using the action in a template

The following template asks for the generator options and then fetches, publishes and registers the generated application:

```yaml title="template.yaml"
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: rails-demo
  title: Rails template
  description: Scaffold a Rails app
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
        railsArguments:
          title: Arguments to run the rails new command
          type: object
          properties:
            minimal:
              title: minimal
              description: Preconfigure a minimal rails app
              type: boolean
            skipBundle:
              title: skipBundle
              description: Don't run bundle install
              type: boolean
            api:
              title: api
              description: Preconfigure smaller stack for API only apps
              type: boolean
            webpacker:
              title: webpacker
              description: Preconfigure Webpack with a particular framework
              type: string
              enum:
                - react
                - vue
                - angular
                - elm
                - stimulus
            database:
              title: database
              description: Preconfigure for the selected database
              type: string
              enum:
                - mysql
                - postgresql
                - sqlite3
                - oracle
                - sqlserver
                - jdbcmysql
                - jdbcsqlite3
                - jdbcpostgresql
                - jdbc

  steps:
    - id: fetch-base
      name: Fetch Base
      action: fetch:rails
      input:
        url: ./template
        values:
          name: ${{ parameters.name }}
          owner: ${{ parameters.owner }}
          system: ${{ parameters.system }}
          railsArguments: ${{ parameters.railsArguments }}

    - name: Write Catalog information
      action: catalog:write
      input:
        component:
          apiVersion: 'backstage.io/v1alpha1'
          kind: Component
          metadata:
            name: ${{ parameters.name }}
            annotations:
              github.com/project-slug: ${{ parameters.repoUrl | projectSlug }}
          spec:
            type: service
            lifecycle: production
            owner: ${{ parameters.owner }}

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

## Action reference

### `fetch:rails`

| Input        | Type     | Required | Description                                                                                                                                                   |
| ------------ | -------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`        | `string` | Yes      | Relative path or absolute URL pointing to the directory tree to fetch.                                                                                        |
| `targetPath` | `string` | No       | Target path within the working directory to download the contents to. Defaults to the root of the workspace. It must not point outside the working directory. |
| `values`     | `object` | Yes      | Values passed to the generator. `values.name` is used as the name of the generated application, and `values.railsArguments` configures `rails new`.           |
| `imageName`  | `string` | No       | Docker image used to run `rails new` when Rails is not installed locally. See [Running with a container image](#running-with-a-container-image).              |

The `values.railsArguments` object supports the following options. Each one is optional, and they map to the flags of the `rails new` command.

| Option               | Type      | Description                                                                                                                                 |
| -------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `minimal`            | `boolean` | Preconfigure a minimal Rails app.                                                                                                           |
| `skipBundle`         | `boolean` | Don't run `bundle install`.                                                                                                                 |
| `skipWebpackInstall` | `boolean` | Don't run the Webpack install.                                                                                                              |
| `skipTest`           | `boolean` | Skip test files.                                                                                                                            |
| `skipActionCable`    | `boolean` | Skip Action Cable files.                                                                                                                    |
| `skipActionMailer`   | `boolean` | Skip Action Mailer files.                                                                                                                   |
| `skipActionMailbox`  | `boolean` | Skip the Action Mailbox gem.                                                                                                                |
| `skipActiveStorage`  | `boolean` | Skip Active Storage files.                                                                                                                  |
| `skipActionText`     | `boolean` | Skip the Action Text gem.                                                                                                                   |
| `skipActiveRecord`   | `boolean` | Skip Active Record files.                                                                                                                   |
| `force`              | `boolean` | Overwrite files that already exist.                                                                                                         |
| `api`                | `boolean` | Preconfigure a smaller stack for API-only apps.                                                                                             |
| `template`           | `string`  | Path to an application template. It can be a file system path or a URL.                                                                     |
| `webpacker`          | `string`  | Preconfigure Webpack with a framework: `react`, `vue`, `angular`, `elm` or `stimulus`.                                                      |
| `database`           | `string`  | Preconfigure the database: `mysql`, `postgresql`, `sqlite3`, `oracle`, `sqlserver`, `jdbcmysql`, `jdbcsqlite3`, `jdbcpostgresql` or `jdbc`. |
| `railsVersion`       | `string`  | Point the Gemfile to a specific Rails version: `dev`, `edge`, `master` or `fromImage`.                                                      |

The action has no outputs. The generated application is written to the workspace so that later steps, such as `publish:github`, can use it.

## Running with a container image

When Rails is not installed locally, the action can run `rails new` in a container if you provide the `imageName` input. This requires a container runner and an allow list of image names, which are options of the `createFetchRailsAction` function exported by the package. The default backend module does not configure either of them, so the `imageName` input is rejected when you only add the module as shown above.

To use a container image, create your own backend module that registers the action with `createFetchRailsAction`, passing a `containerRunner` and the `allowedImageNames` that templates may use. Templates can then set the image:

```yaml title="template.yaml"
steps:
  - id: fetch-base
    name: Fetch Base
    action: fetch:rails
    input:
      url: ./template
      imageName: repository/rails:tag
      values:
        name: ${{ parameters.name }}
        owner: ${{ parameters.owner }}
        system: ${{ parameters.system }}
        railsArguments: ${{ parameters.railsArguments }}
```
