---
'@backstage/plugin-scaffolder-react': patch
---

`Stepper` now honors `formProps.omitExtraData` and `formProps.liveOmit` so inactive conditional schema branch values (such as `dependencies` / `oneOf` branches) are omitted from the review step and submitted values while preserving values from other steps. `Stepper` also disables form edits and step navigation (`Back` and step labels) while async validation is pending.

With `omitExtraData` enabled, steps that share an object or array key replace that key's entire value when submitted or live-omitted; nested values from another step are not merged. Custom fields that store a plain object without declared properties need `additionalProperties: true` in their schema to preserve those values.
