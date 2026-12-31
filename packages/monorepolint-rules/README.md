# @backstage/monorepolint-rules

Check and fix Backstage package metadata in a Yarn or pnpm workspace. Install
`@monorepolint/cli` and `@backstage/monorepolint-rules` as development dependencies
in the workspace root, then add `.monorepolint.config.mjs` there.

```js
import { recommended } from '@backstage/monorepolint-rules';

export default {
  rules: recommended({ publish: false }),
};
```

Set `publish` to `true` if you publish packages from this workspace. The option
is required. It selects additional checks and never publishes anything.

Run `mrl check` from the workspace root to report violations and `mrl check --fix`
to apply fixes. If you used `backstage-cli repo fix --publish`, choose
`publish: true`. For `backstage-cli repo fix` without that flag, choose `false`.
Replace `--check` in CI with the read-only `mrl check` command.

## Individual rules

Each rule is also exported as a factory. For example, to check only plugin
relationships, include the workspace root so the rule can see all packages.

```js
import { pluginMetadata } from '@backstage/monorepolint-rules';

export default {
  rules: [pluginMetadata({ includeWorkspaceRoot: true })],
};
```

| Rule                | Purpose                                                     | Enabled    |
| ------------------- | ----------------------------------------------------------- | ---------- |
| `packageRole`       | Validate the role of packages with a `backstage` field      | Always     |
| `packageExports`    | Synchronize `exports`, `typesVersions` and `publishConfig`  | Always     |
| `sideEffects`       | Set missing `sideEffects` flags for web and common packages | Always     |
| `eslintFactoryPath` | Update legacy ESLint factory paths                          | Always     |
| `repository`        | Set repository directories using the root repository field  | Publishing |
| `pluginMetadata`    | Infer plugin IDs and link plugins, libraries and modules    | Publishing |
| `peerModules`       | Validate plugin peer module declarations                    | Publishing |

See [Package Metadata](https://backstage.io/docs/tooling/package-metadata/) for
the meaning of each field. Standalone packages must maintain these fields manually.
