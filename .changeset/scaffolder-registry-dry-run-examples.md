---
'@backstage/backend-defaults': patch
---

The output schema of each action in the actions registry now lists the outputs of the action's `examples` in its `examples` keyword. Consumers that generate sample outputs from the schema, such as scaffolder dry runs of actions that don't support dry run, now use these values instead of generic placeholders.
