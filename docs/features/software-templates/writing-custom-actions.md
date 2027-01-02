---
id: writing-custom-actions
title: Writing Custom Actions
description: How to write your own actions
---

If you want to extend the functionality of the [Scaffolder](../../references/glossary.md#scaffolder), you can do so
by writing custom actions which can be used alongside our
[built-in actions](./builtin-actions.md).

## Streamlining Custom Action Creation with Backstage CLI

The creation of custom actions in Backstage has never been easier thanks to the Backstage CLI. This tool streamlines the
setup process, allowing you to focus on your actions' unique functionality.

Start by using the `yarn backstage-cli new` command to generate a scaffolder module. This command sets up the necessary
boilerplate code, providing a smooth start:

```sh
$ yarn backstage-cli new
? What do you want to create?
  web-library - A library package, exporting shared functionality for web environments
  node-library - A library package, exporting shared functionality for Node.js environments
  catalog-provider-module - An Entity Provider module for the Software Catalog
> scaffolder-backend-module - A module exporting custom actions for @backstage/plugin-scaffolder-backend
  frontend-plugin - A new frontend plugin
  backend-plugin - A new backend plugin
  backend-plugin-module - A new backend module that extends an existing backend plugin
(Move up and down to reveal more choices)
```

When prompted, select the option to generate a `scaffolder-backend-module` using the down arrow key. This creates a solid foundation for your custom
action. Enter the name of the module you wish to create, and the CLI will generate the required files and directory
structure.

## Writing your Custom Action

After running the command, the CLI will create a new directory with your new scaffolder module. This directory will be
the working directory for creating the custom action. It will contain all the necessary files and boilerplate code to
get started.

Let's create a simple action that adds a new file and some contents that are passed as `input` to the function. Within
the generated directory, locate the file at `src/actions/example/example.ts`. Feel free to rename this file along with
its generated unit test. We will replace the existing placeholder code with our custom action code as follows:

```ts title="With Zod"
import { resolveSafeChildPath } from '@backstage/backend-plugin-api';
import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
import fs from 'fs-extra';
import { type z } from 'zod/v3';

export const createNewFileAction = () => {
  return createTemplateAction({
    id: 'acme:file:create',
    description: 'Create an Acme file.',
    schema: {
      input: {
        contents: z => z.string({ description: 'The contents of the file' }),
        filename: z =>
          z.string({
            description: 'The filename of the file that will be created',
          }),
      },
    },

    async handler(ctx) {
      await fs.outputFile(
        resolveSafeChildPath(ctx.workspacePath, ctx.input.filename),
        ctx.input.contents,
      );
    },
  });
};
```

So let's break this down. The `createNewFileAction` is a function that returns a
`createTemplateAction`, and it's a good place to pass in dependencies which
close over the `TemplateAction`. Take a look at our
[built-in actions](https://github.com/backstage/backstage/blob/master/plugins/scaffolder-backend/src/scaffolder/actions/builtin)
for reference.

The `createTemplateAction` takes an object which specifies the following:

- `id` - A **unique** ID for your custom action. We encourage you to namespace these
  in some way so that they won't collide with future built-in actions that we
  may ship with the `scaffolder-backend` [plugin](../../references/glossary.md#plugin).
- `description` - An optional field to describe the purpose of the action. This will populate in the `/create/actions`
  endpoint.
- `schema.input` - A schema for input values to your function
- `schema.output` - A schema for values which are output from the
  function using `ctx.output`
- `handler` - the actual code which is run as part of the action, with a context

### Use Standard Schema

You can pass schemas directly to `createTemplateAction` if they support [Standard Schema and Standard JSON Schema](https://standardschema.dev/) with draft-07 conversion. Supply an input schema and, optionally, an output schema. Use the same registration style for both schemas. The input JSON Schema must declare `type: "object"` at its root.

This example uses Zod 4. The template supplies a string, and the handler receives a number.

```ts
import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
import { z } from 'zod/v4';

export const convertDuration = createTemplateAction({
  id: 'example:convertDuration',
  schema: {
    input: z.object({ days: z.string().trim().min(1).pipe(z.coerce.number()) }),
    output: z.object({ hours: z.number() }),
  },
  async handler(ctx) {
    ctx.output('hours', ctx.input.days * 24);
  },
});
```

The Scaffolder checks permissions against the original template input. Only Standard Schema actions validate and transform input before invoking the handler. Actions that use deprecated Zod v3 callbacks rely on the workflow’s JSON Schema check. If you supply an output schema, the action collects the values from `ctx.output` and validates them together when the handler returns. If the handler throws or output validation fails, the action discards all buffered values. An output validation failure cannot undo changes the handler has already made.

If you cancel a task during validation, the Scaffolder stops waiting for the result. It skips the handler if input validation is pending and discards buffered values if output validation is pending. The validator itself can continue to run. Use `ctx.signal` to stop work in the handler.

For a step with `each`, the Scaffolder checks the JSON Schema and permissions for all items before it starts the first item. It runs additional schema validation and transformations for each item just before it calls the handler. If a later item fails validation, changes made by earlier items remain.

### Naming Conventions

Try to keep names consistent for both your own custom actions, and any actions contributed to open source. We've found
that a separation of `:` and using a verb as the last part of the name works well.
We follow `provider:entity:verb` or as close to this as possible for our built-in actions. For example,
`github:actions:create` or `github:repo:create`.

Also feel free to use your company name to namespace them if you prefer too, for example `acme:file:create` like above.

Prefer to use `camelCase` over `snake_case` or `kebab-case` for these actions if possible, which leads to better reading
and writing of template [entity](../../references/glossary.md#entity) definitions.

### Adding a TemplateExample

A TemplateExample is a way to document different ways that your custom action can be used. Once added, it will be visible
in your Backstage instance under the [/create/actions](https://demo.backstage.io/create/actions) path. You can have multiple
examples for one action that can demonstrate different combinations of inputs and how to use them.

#### Define TemplateExamples

Below is a sample TemplateExample that is used for `publish:github`. The source code is available
on [GitHub](https://github.com/backstage/backstage/blob/master/plugins/scaffolder-backend-module-github/src/actions/github.examples.ts)
and preview on [demo.backstage.io/create/actions](https://demo.backstage.io/create/actions#publish-github)

```ts title="With JSON Schema"
import { TemplateExample } from '@backstage/plugin-scaffolder-node';
import yaml from 'yaml';

export const examples: TemplateExample[] = [
  {
    description: 'Initializes a GitHub repository with a description.',
    example: yaml.stringify({
      steps: [
        {
          id: 'publish',
          action: 'publish:github',
          name: 'Publish to GitHub',
          input: {
            repoUrl: 'github.com?repo=repo&owner=owner',
            description: 'Initialize a git repository',
          },
        },
      ],
    }),
  },
  {
    description:
      'Initializes a GitHub repository with public repo visibility, if not set defaults to private',
    example: yaml.stringify({
      steps: [
        {
          id: 'publish',
          action: 'publish:github',
          name: 'Publish to GitHub',
          input: {
            repoUrl: 'github.com?repo=repo&owner=owner',
            repoVisibility: 'public',
          },
        },
      ],
    }),
  },
];
```

#### Register TemplateExample with your custom action

It is also crucial
to [register](https://github.com/backstage/backstage/blob/master/plugins/scaffolder-backend-module-github/src/actions/github.ts#L126)
the `TemplateExample` when calling `createTemplateAction` by including the `examples`
property.

```ts
return createTemplateAction({
  id: 'publish:github',
  description:
    'Initializes a git repository of contents in workspace and publishes it to GitHub.',
  examples,
  // ...rest of the action configuration
});
```

#### Test TemplateAction examples

It is also possible to test your example TemplateActions. You can see a sample test
on [GitHub](https://github.com/backstage/backstage/blob/master/plugins/scaffolder-backend-module-github/src/actions/github.examples.test.ts)

### The context object

When the action `handler` is called, we provide you a `context` as the only
argument. It looks like the following:

- `ctx.baseUrl` - a string where the template is located
- `ctx.checkpoint` - allows you to implement [idempotent actions](https://github.com/backstage/backstage/tree/master/beps/0004-scaffolder-task-idempotency)
  by skipping functions that already executed successfully on a previous run. Used with [task recovery](./configuration.md#task-recovery).
- `ctx.logger` - a [LoggerService](../../backend-system/core-services/logger.md) instance for additional logging inside your action
- `ctx.workspacePath` - a string of the working directory of the template run
- `ctx.input` - an object which should match the schema provided in the
  `schema.input` part of the action definition
- `ctx.output` - a function which you can call to set outputs that match the
  schema in `schema.output` for ex. `ctx.output('downloadUrl', myDownloadUrl)`
- `createTemporaryDirectory` a function to call to give you a temporary
  directory somewhere on the runner, so you can store some files there rather
  than polluting the `workspacePath`
- `ctx.metadata` - an object containing a `name` field, indicating the template
  name. More metadata fields may be added later.

### Using Core Services in Custom Actions

If your custom action requires core services such as `config` or `cache` they can be imported in the dependencies and
passed to the custom action function.

```ts title="module.ts"
import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';

...

env.registerInit({
  deps: {
    scaffolder: scaffolderActionsExtensionPoint,
    cache: coreServices.cache,
    config: coreServices.rootConfig,
  },
  async init({scaffolder, cache, config}) {
    scaffolder.addActions(
      customActionNeedingCacheAndConfig({cache: cache, config: config}),
    );
  })
```

### Using Checkpoints in Custom Actions

Idempotent action could be achieved via the usage of checkpoints, for example:

```ts title="plugins/my-company-scaffolder-actions-plugin/src/vendor/my-custom-action.ts"
const res = await ctx.checkpoint?.({
  key: 'create.projects',
  fn: async () => {
    const projectStgId = createStagingProjectId();
    const projectProId = createProductionProjectId();

    return {
      projectStgId,
      projectProId,
    };
  },
});
```

You have to define the unique key in the scope of the scaffolder task for your checkpoint. During the execution task engine
will check if the checkpoint with such a key was already executed or not, if yes, and the run was successful, the callback
will be skipped and instead the stored value will be returned.

Whenever you change the return type of the checkpoint, we encourage you to change the ID.
For example, you can embed the versioning or another indicator for that (instead of using key `create.projects`, it can
be `create.projects.v1`).
If you'll preserve the same key, and you'll try to restart the affected task, it will fail on this checkpoint.
The cached result will not match with the expected updated return type.
By changing the key, you'll invalidate the cache of the checkpoint.

## Contributed Community Actions

You can find a list of community-contributed and open-source actions by:

- Going to the [Backstage Plugin Directory](https://backstage.io/plugins/) and filter by `scaffolder`!
- Checking out the [Community Plugins Repo](https://github.com/backstage/community-plugins)!
