---
'@backstage/frontend-adapter-tanstack-router': minor
---

**BREAKING**: The `@tanstack/react-router` peer dependency is now pinned to `1.170.46`, and `@tanstack/history` requires `^1.162.5`.

Since TanStack Router 1.136.5, a relative target in page content rendered by `TanStackPageRouter` resolves from the route that matches it, `<mount>/$`. A target such as `./edit` now resolves to the current location instead of the path below it. Use `to="./$"` with `params={{ _splat: 'edit' }}` instead. This also applies to relative BUI link targets in those pages, which follow TanStack's rules.

`TanStackPageRouter` no longer registers a separate route for the page root alongside the splat route, which TanStack now warns about.
