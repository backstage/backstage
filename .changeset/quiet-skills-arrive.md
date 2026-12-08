---
'@backstage/cli-module-ai': minor
---

Added a new CLI module, `@backstage/cli-module-ai`, that installs AI skills from your Backstage catalog into your coding agents. It is not part of the default CLI modules, so add it to your root `package.json` to use it.

- `backstage-cli ai resolve` shows which `AiResource` skills apply to the component you are working on, and why each was or was not selected.
- `backstage-cli ai skills sync` installs the applicable skills into agents such as Claude Code, Codex, and Cursor, using skills.sh. It requires Node.js 22.20 or later, and turns skills.sh telemetry off unless you set `DISABLE_TELEMETRY`. Skills are copied into the skills directory of each agent, and a failed installation makes the command exit with an error. It compares each skill with its source and installs only into the agents whose copy is missing or out of date. Each skill source must be a single skill with a name and description in its `SKILL.md`, and only one sync runs at a time in a project.
- `backstage-cli ai skills status` shows which of those skills are installed, and `--check` fetches the skills and fails when one is missing or out of date for any agent.
- `backstage-cli ai hooks install` adds a session start hook for Claude Code or Codex that keeps your skills in sync without interrupting your session.
- Source locations on GitHub Enterprise and GitLab hosts are told apart using `GH_HOST` and the `integrations` in your `app-config.yaml`.
- A skill can point at a directory on your machine with a `file:` source location, to develop and test it before publishing. These are only used with `--allow-file-sources`.
