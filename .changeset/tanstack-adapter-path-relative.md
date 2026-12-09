---
'@backstage/frontend-adapter-tanstack-router': patch
---

Relative link and navigation targets passed through Backstage routing, for example by Backstage UI links, are now resolved from the current location inside TanStack Router pages. Previously they were resolved from the matched route, which could drop part of the target in newer versions of TanStack Router.
