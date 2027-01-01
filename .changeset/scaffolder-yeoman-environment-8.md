---
'@backstage/plugin-scaffolder-backend-module-yeoman': patch
---

Updated `yeoman-environment` to version 8. Generator prompts now run on Inquirer 15 instead of 13. A prompt with an unknown `type` is now rejected instead of being treated as a text input.
