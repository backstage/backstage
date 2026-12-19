---
'@backstage/plugin-scaffolder-node': minor
---

`createTemplateAction` now accepts input and output schemas that support Standard Schema validation and Standard JSON Schema conversion to draft-07. The handler receives validated input. If you provide an output schema, the action validates the combined output before it becomes available to later steps. Existing Zod callbacks continue to work.
