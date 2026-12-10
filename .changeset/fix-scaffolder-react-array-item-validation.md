---
'@backstage/plugin-scaffolder-react': patch
---

Fixed custom field validation for array fields with object items, where validators received the whole array instead of the individual item's field value. Validation errors, including those for fields added through `dependencies`, are now reported on the array item they belong to.

If you have a custom field validator that worked around the old behavior by checking whether its input was an array, update it to expect the single field value instead. Otherwise it may start reporting errors for valid input.
