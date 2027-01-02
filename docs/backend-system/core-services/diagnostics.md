---
id: diagnostics
title: Diagnostics Service (alpha)
description: Report deprecations and capability incompatibilities from backend plugins.
---

Depend on `diagnosticsServiceRef` when a plugin detects a deprecated option or an unavailable capability. The service derives attribution from the plugin scope. Report each observation, even on repeated requests. The default service logs a warning once per code and optional key within each plugin.

```ts
import { coreServices } from '@backstage/backend-plugin-api';
import { diagnosticsServiceRef } from '@backstage/backend-plugin-api/alpha';

env.registerInit({
  deps: { config: coreServices.rootConfig, diagnostics: diagnosticsServiceRef },
  async init({ config, diagnostics }) {
    if (config.has('example.oldOption')) {
      diagnostics.report({
        code: 'old-config-option',
        key: 'example.oldOption',
        impact: 'none',
        message: 'example.oldOption is deprecated.',
        remediation: 'Use example.newOption instead.',
      });
    }
  },
});
```

Choose a stable code for the check and a key for each item that can be fixed independently. Impact describes current behavior: a deprecated option that still works has impact `none`. Use `degraded` for partial functionality or `unavailable` when the affected capability is skipped entirely.
