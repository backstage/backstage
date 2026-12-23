# @backstage/ui-devx

Opinionated components for building developer experiences with [Backstage UI](https://ui.backstage.io). You can use them in React applications without the Backstage frontend runtime.

Install `@backstage/ui-devx` alongside `@backstage/ui` and load `@backstage/ui/css/styles.css` once in your app. Import general-purpose components from `@backstage/ui`.

```tsx
import { Button } from '@backstage/ui';
import { EmptyState } from '@backstage/ui-devx';

<EmptyState
  title="No matching components"
  action={<Button onPress={clearFilters}>Clear filters</Button>}
/>;
```

Browse the [component catalog](https://ui.backstage.io/components) for usage examples and theming options.
