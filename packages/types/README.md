# Common TypeScript types used within Backstage

Contains some common types that are used widely within the rest of the Backstage project and in plugins.

This package will be imported both by the frontend and backend.

## Versioned opaque types

Use `createOpaqueType` when a factory returns a value that callers pass on to another
package without needing to know its internal representation. Keep the helper
private to the code that creates or reads those values.

```ts
import { createOpaqueType } from '@backstage/types';

const Widget = createOpaqueType<{
  public: { readonly $$type: 'example/Widget' };
  versions: { version: 'v1'; label: string };
}>({ type: 'example/Widget', versions: ['v1'] });

export type WidgetRef = typeof Widget.TPublic;

export function createWidget(label: string): WidgetRef {
  return Widget.create('v1', { label });
}
```

`Widget.isType(value)` checks the type identifier. Use
`Widget.toInternal(value)` to also check that the version is supported before
reading `label`. Neither check validates the shape of the remaining properties.

To accept existing widgets that have no version property, include their shape
in the union and list `undefined` as a supported version.

```ts
const Widget = createOpaqueType<{
  public: { readonly $$type: 'example/Widget' };
  versions:
    | { version: undefined; name: string }
    | { version: 'v1'; label: string };
}>({ type: 'example/Widget', versions: [undefined, 'v1'] });

function getLabel(widget: typeof Widget.TPublic) {
  const value = Widget.toInternal(widget);
  return value.version === undefined ? value.name : value.label;
}
```

## Links

- [The Backstage homepage](https://backstage.io)
