# @backstage/opaque

Use `OpaqueType` when a factory returns a value that callers pass on to another
package without needing to know its internal representation. Keep the helper
private to the code that creates or reads those values.

```ts
import { OpaqueType } from '@backstage/opaque';

const Widget = OpaqueType.create<{
  public: { readonly $$type: 'example/Widget' };
  versions: { version: 'v1'; label: string };
}>({ type: 'example/Widget', versions: ['v1'] });

export type WidgetRef = typeof Widget.TPublic;

export function createWidget(label: string): WidgetRef {
  return Widget.createInstance('v1', { label });
}
```

`Widget.isType(value)` checks the type identifier. Use
`Widget.toInternal(value)` to also check that the version is supported before
reading `label`. Neither check validates the shape of the remaining properties.
