---
'@backstage/create-app': patch
---

New apps now use `@testing-library/react` `^16.0.0` and `@testing-library/dom` `^10.0.0`, the same versions as new plugins. To update an existing app, run `yarn workspace app add --dev @testing-library/react@^16.0.0 @testing-library/dom@^10.0.0`.
