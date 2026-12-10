---
'@backstage/frontend-adapter-tanstack-router': minor
---

**BREAKING**: The `@tanstack/react-router` peer dependency is now pinned to `1.170.46`, and `@tanstack/history` requires `^1.162.5`.

Since TanStack Router 1.136.5, a relative target below the page, such as `./edit`, in content rendered by `TanStackPageRouter` resolves to the current location, because TanStack resolves it from the catch-all route that renders the content. This also applies to relative BUI link targets in those pages. To link between pages of your own with relative targets, declare them as routes with `createTanStackPageRouter`, or use app-absolute paths or route refs.

`TanStackPageRouter` no longer registers a separate route for the page root alongside the catch-all route, which TanStack now warns about.
