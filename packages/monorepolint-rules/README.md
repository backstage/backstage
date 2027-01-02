# @backstage/monorepolint-rules

Check and fix Backstage package metadata in a Yarn or pnpm workspace. Install
`@monorepolint/cli@0.6.0-alpha.7` and `@backstage/monorepolint-rules` as development dependencies
in the workspace root, then add `.monorepolint.config.mjs` there.

```js
import { recommended } from '@backstage/monorepolint-rules';

export default {
  rules: recommended(),
};
```

Run `mrl check` from the workspace root to report violations and `mrl check --fix`
to apply fixes. The recommended rules link plugins, libraries and modules even
in private workspaces. The repository rule skips workspaces without a root
`repository` field.

## Individual rules

Each rule is also exported as a factory. For example, to check only plugin
relationships, include the workspace root so the rule can see all packages.

```js
import { pluginMetadata } from '@backstage/monorepolint-rules';

export default {
  rules: [pluginMetadata({ includeWorkspaceRoot: true })],
};
```

| Rule                | Purpose                                                     |
| ------------------- | ----------------------------------------------------------- |
| `packageRole`       | Validate the role of packages with a `backstage` field      |
| `packageExports`    | Synchronize `exports`, `typesVersions` and `publishConfig`  |
| `sideEffects`       | Set missing `sideEffects` flags for web and common packages |
| `eslintFactoryPath` | Update legacy ESLint factory paths                          |
| `repository`        | Set repository directories using the root repository field  |
| `pluginMetadata`    | Infer plugin IDs and link plugins, libraries and modules    |
| `peerModules`       | Validate plugin peer module declarations                    |

See [Package Metadata](https://backstage.io/docs/tooling/package-metadata/) for
the meaning of each field. Standalone packages must maintain these fields manually.
