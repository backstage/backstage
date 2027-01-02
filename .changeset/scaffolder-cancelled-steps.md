---
'@backstage/plugin-scaffolder-react': patch
---

Keep collecting logs and errors until a cancelled task finishes. Active steps use their final log for the result and end time, or the completion time if no final log arrives. Steps that have not started are skipped and finished steps retain their results. Recovery resets the task and its steps. Replaying completion events refreshes the task status without repeated requests for duplicate events.
