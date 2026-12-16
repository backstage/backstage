# @backstage/cli-module-plugin-analyzer

Measure the eager size of frontend plugins and modules. Add this CLI module to the root dev dependencies alongside your existing Backstage CLI modules.

Run the analysis from the repository root. Set the CI budget in a root-owned script or workflow so changes go through repository-owner review.

```sh
yarn backstage-cli repo analyze-eager-size
yarn backstage-cli repo analyze-eager-size --check 50k \
  --override @example/plugin-catalog=80k \
  --override @example/plugin-search=30k
```

Each row reports one public entry point whose default export is a frontend plugin, module, or feature loader. The analyzer bundles that export for production and sums the raw and individually compressed sizes (using `gzip`) of its emitted JavaScript, CSS, and assets. Dynamic imports are lazy boundaries. Dependencies supplied by the module federation host are external. MUI, Emotion, and Zod count when retained.

The optional `--check` budget is in compressed bytes per entry point. Both flags accept whole bytes or a case-insensitive decimal suffix (`k`, `m`, or `g`). For example, `50k` means 50,000 bytes. Each `--override` replaces the global budget for every feature entry point in the named package. CI fails when an entry exceeds its budget or analysis fails. Each entry is measured independently, so shared code can appear in several rows. The repository command compiles up to four entries at once. Use `--concurrency` to adjust parallelism.

When an entry exceeds its compressed size budget, the summary shows how much raw output comes from the feature package and its five largest retained dependencies. For each listed dependency with a traceable import, the summary shows one shortest chain of resolved modules from the feature entry point. The importer count is the number of distinct files outside the dependency that import it in the active graph. Rspack can skip re-export files during tree-shaking. Smaller dependencies are grouped together. Unattributed bytes include bundler code and output without a known source package.

Use `--output json` to write the report to stdout. The `entries` array includes sizes in bytes, the effective budget when supplied, and an `error` for any entry that could not be analyzed. Over-budget entries include a `breakdown` with the feature's own bytes and every retained dependency with attributable bytes. CI receives the same exit status in either format.
