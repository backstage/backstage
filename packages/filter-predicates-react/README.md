# @backstage/filter-predicates-react

React components for showing and editing
[filter predicates](https://backstage.io/docs/filter-predicates/), built with
Backstage UI.

This package is in early development and its API might change between releases.

```tsx
import { FilterPredicateEditor } from '@backstage/filter-predicates-react';

<FilterPredicateEditor
  label="Entity filter"
  fields={[
    { path: 'kind', label: 'Kind', type: 'enum', values: [{ value: 'API' }] },
    { path: 'metadata.tags', label: 'Tags', type: 'array' },
  ]}
  value={filter}
  onChange={setFilter}
/>;
```

## Documentation

- [Editing filter predicates in React](https://backstage.io/docs/filter-predicates/react-editor)
- [Customizing the editor](https://backstage.io/docs/filter-predicates/react-customizing)
- [Editor accessibility](https://backstage.io/docs/filter-predicates/react-accessibility)
