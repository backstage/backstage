---
'@backstage/core-components': patch
---

Avoid syntax-highlighting long snippets in six live-confirmed ReDoS-affected grammars, and in the grammars that embed them, while preserving highlighting for other languages and keeping the full text available for reading and copying. Long snippets in other supported languages are highlighted once their own grammar has loaded, and languages without a grammar, such as `text`, are not affected.
