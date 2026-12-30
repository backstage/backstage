---
'@backstage/plugin-scaffolder-backend': patch
'@backstage/plugin-scaffolder-common': patch
'@backstage/plugin-scaffolder-node': patch
---

Adds database storage for task suspensions, tracks retry attempts separately, and adds an authorized endpoint for resuming suspended tasks in preparation for gated workflows. Resume authorization evaluates the live suspension of the current attempt, including new suspension principal and reason permission rules, and audit records include the resume outcome and policy context.
