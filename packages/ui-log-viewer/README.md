# @backstage/ui-log-viewer

A log viewer for [Backstage UI](https://ui.backstage.io) with search, filtering, line selection and ANSI colors. You can use it in React applications without the Backstage frontend runtime.

Install `@backstage/ui-log-viewer` alongside `@backstage/ui` and load `@backstage/ui/css/styles.css` once in your app.

```tsx
import { LogViewer } from '@backstage/ui-log-viewer';

<div style={{ height: 480 }}>
  <LogViewer text={log} />
</div>;
```

The viewer fills its container, so the container needs a height. See the [documentation](https://ui.backstage.io/components/log-viewer) for examples and the props.
