---
'@backstage/cli': patch
---

Updated the ESLint plugins and configs used by the lint configuration to versions that also support ESLint 10: `eslint-plugin-jest` to `^29.17.1`, `eslint-plugin-react-hooks` to `^7.1.1`, and `eslint-config-prettier` to `^10.1.8`. The enabled rules are unchanged, and the React Compiler rules from `eslint-plugin-react-hooks` are not turned on.
