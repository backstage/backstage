# Backstage workspace rules

Run `yarn fix` from the repository root to update package manifests and ESLint factory paths. Use `yarn fix --check --stats` to see violations and per-rule timings without writing files.

Register rules in [the root config](../../.monorepolint.config.mjs). The plugin metadata rule runs at the workspace root so it can resolve IDs across packages before linking modules to their plugins.
