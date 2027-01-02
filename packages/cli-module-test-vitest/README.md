# @backstage/cli-module-test-vitest

CLI module that runs the tests of a package with [Vitest](https://vitest.dev)
instead of Jest. A package opts in with a `vitest.config.*` file in its
directory. All other packages keep using Jest.

```ts title="vitest.config.ts"
import { createVitestConfig } from '@backstage/cli-module-test-vitest/config';

export default createVitestConfig(__dirname);
```

## Commands

| Command        | Description                               |
| :------------- | :---------------------------------------- |
| `package test` | Run tests, forwarding arguments to Vitest |

## Documentation

- [Vitest Test Module](https://backstage.io/docs/tooling/cli/module-test-vitest)
- [Backstage Documentation](https://backstage.io/docs)
