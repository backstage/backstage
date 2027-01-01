# @backstage/cli-module-ai

## 0.1.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.10.5-next.0
  - @backstage/cli-node@0.5.0-next.1
  - @backstage/catalog-client@1.16.6-next.0
  - @backstage/config@1.3.13-next.0
  - @backstage/config-loader@1.11.7-next.1
  - @backstage/errors@1.4.2-next.0
  - @backstage/filter-predicates@0.2.3-next.0

## 0.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0
  - @backstage/config-loader@1.11.7-next.0

## 0.1.1

### Patch Changes

- e767196: Added a new CLI module, `@backstage/cli-module-ai`, that installs AI skills from your Backstage catalog into your coding agents. It is not part of the default CLI modules, so add it to your root `package.json` to use it.

  - `backstage-cli ai resolve` shows which `AiResource` skills apply to the component you are working on, and why each was or was not selected.
  - `backstage-cli ai skills sync` installs the applicable skills into agents such as Claude Code, Codex, and Cursor, using skills.sh. It requires Node.js 22.20 or later, and turns skills.sh telemetry off unless you set `DISABLE_TELEMETRY`. Skills are copied into the skills directory of each agent, and a failed installation makes the command exit with an error. It trusts `skills-lock.json` and installs only into the agents whose skills directory does not have a skill that the lock file records from the same source. Skills that are not yet installed are fetched first, to check that each source is a single skill with a name and description in its `SKILL.md`, and are installed from the commit that was checked. In a project, it refuses to install through a symlinked skills directory or `skills-lock.json`.
  - `backstage-cli ai skills status` shows which of those skills are installed, and `--check` fails when any of them is not installed for every target agent.
  - `backstage-cli ai hooks install` adds a session start hook for Claude Code or Codex that keeps your skills in sync without interrupting your session.
  - Source locations on GitHub Enterprise and GitLab hosts are told apart using `GH_HOST` and the `integrations` in your `app-config.yaml`.
  - A skill can point at a directory on your machine with a `file:` source location, to develop and test it before publishing. These are only used with `--allow-file-sources`.

- Updated dependencies
  - @backstage/catalog-model@1.10.4
  - @backstage/cli-node@0.4.0
  - @backstage/filter-predicates@0.2.2
  - @backstage/catalog-client@1.16.5
  - @backstage/config-loader@1.11.6
  - @backstage/config@1.3.12
  - @backstage/errors@1.4.1
