---
'@backstage/plugin-catalog-backend-module-msgraph': patch
---

The default user transformer now stores the user's `jobTitle` and `officeLocation` in the `graph.microsoft.com/job-title` and `graph.microsoft.com/office-location` annotations when they are set. Both fields are already part of the default user query.
