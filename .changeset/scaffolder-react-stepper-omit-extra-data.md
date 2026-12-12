---
'@backstage/plugin-scaffolder-react': patch
---

`Stepper` now honors `formProps.omitExtraData` and `formProps.liveOmit` so inactive conditional schema branch values (such as `dependencies` / `oneOf` branches) are omitted from the review step and submitted values while preserving values from other steps. `Stepper` also disables form edits and step navigation (`Back` and step labels) while async validation is pending.
