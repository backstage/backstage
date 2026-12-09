---
'@backstage/frontend-adapter-tanstack-router': patch
---

Relative link and navigation targets passed through Backstage routing, for example by Backstage UI links, are now resolved through the nearest enclosing route scope inside TanStack Router pages: the declared route in a page's own route tree, otherwise the page or sub-page mount. Previously they were resolved from the matched route template: `..` targets could drop part of the current path at any supported version, and newer versions also dropped it for `./` targets.
