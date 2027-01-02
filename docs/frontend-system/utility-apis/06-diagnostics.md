---
id: diagnostics
title: Diagnostics Utility API (alpha)
description: Report deprecations and capability incompatibilities from frontend plugins.
---

Use the diagnostics utility API to report a finding from an extension. In a component, obtain the closest app node with `useAppNode()`. Pass the node when available. It identifies the extension and gives the reporter access to its plugin through `node.spec.plugin`.

```ts
import { useApi, useAppNode } from '@backstage/frontend-plugin-api';
import { diagnosticsApiRef } from '@backstage/frontend-plugin-api/alpha';

const diagnostics = useApi(diagnosticsApiRef);
const node = useAppNode();

// Inside the handler that encounters the deprecated setting:
if (node) {
  diagnostics.report({
    node,
    code: 'deprecated-view',
    impact: 'none',
    message: 'The legacy view setting is deprecated.',
    remediation: 'Select the table view instead.',
  });
}
```

Outside an extension boundary, `useAppNode()` returns `undefined`. If you have the plugin instance there, pass `plugin` alone so the reporter can still access its metadata.

The default implementation warns in the browser console once per source, code, and optional key. Use a key to distinguish items with the same code that can be fixed independently. Framework code can supply an explicit source when reporting about another plugin's node. Early app wiring observations retain their original timestamp and are forwarded once final API registration selects a reporter.
