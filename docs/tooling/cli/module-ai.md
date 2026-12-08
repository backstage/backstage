---
id: module-ai
title: AI Module
description: CLI commands for installing the AI skills from your Backstage catalog.
---

The AI module (`@backstage/cli-module-ai`) resolves which `AiResource` skills
apply to the repository you are working in and installs them into your coding
agents using [`skills.sh`](https://github.com/vercel-labs/skills).

## Installation

This module is not part of `@backstage/cli-defaults`. Add it to your root
`package.json` and the CLI discovers it automatically:

```bash title="From your root directory"
yarn add --dev @backstage/cli-module-ai
```

## Prerequisites

Before using the AI commands you need:

- A signed-in session on your Backstage instance, created with [`auth login`](./module-auth.md#auth-login).
- A catalog backend that has the AI model module installed and supports `$contains` predicate queries on entity relations. See [AI in the Catalog](../../ai/ai-in-the-catalog.md).
- Node.js 22.20 or later for `ai skills sync`, because `skills` requires it. The command fails before installing anything on an older version, and `--dry-run` works on any version.
- A git `origin` remote and a catalog component for the current folder, or the `--entity` option. See [How the component is found](#how-the-component-is-found).

## How the component is found

Without `--entity`, the commands look up the component in the catalog based on
your current folder in the repository of the git `origin` remote.

The command uses the component whose `backstage.io/source-location` annotation points at the current folder or the nearest parent folder of that repository, which is the annotation catalog providers set for components registered from a repository. Any entity can declare this annotation, so the command only trusts it when the entity's `backstage.io/managed-by-location` annotation, which entities cannot set themselves, is in the same repository, or for a `file:` location, a `file:` location in the same checkout, where a linked checkout of the repository counts as the same checkout as the main one. If several components point at the same folder, the command fails and asks you to pass `--entity`.

If no component has a matching `backstage.io/source-location`, the command falls back to the component that was read from a catalog file, such as `catalog-info.yaml`, in the current folder or the nearest parent folder. The catalog records this in the `backstage.io/managed-by-location` annotation, which entities cannot set themselves. If several components were read from catalog files in that folder, or none match, the command fails and asks you to pass `--entity`.

Locations registered as `file:` paths, for example in local development, count too when they are inside the current git checkout, or inside the main checkout when your checkout was created with `git worktree add`. Paths are compared by their real paths.

Pass `--entity` to skip this lookup and choose the component yourself.

## ai resolve

Show which catalog skills apply to the current repository, and why.

```text
Usage: backstage-cli ai resolve [options]

Options:
  --entity <string>    Component to resolve against (skips git remote detection)
  --agent <string>     Target agent, repeatable (default: detected)
  --output <string>    Output format: human (default), json
  --instance <string>  Name of the instance to use
  --allow-file-sources Allow skills whose source location is a local directory (file:)
```

Prints the resolved component, its owner and system, your groups and their
ancestor groups, and every candidate skill with whether it was selected and
why. Use it to debug skill selection and as the dry run for `ai skills sync`.

Skills are grouped into selected and skipped, each with the reason, and a
summary line ends the output. Output is colored on a terminal. Set `NO_COLOR`
to turn colors off; piped output is never colored.

```text
Component:       component:default/payments-service
Owner:           group:default/payments
System:          system:default/checkout
User:            user:default/demo-user
User groups:     -
Ancestor groups: group:default/engineering
Target agents:   claude-code

Selected (3)
  ✔ airesource:default/commenting-standards  owned by group:default/engineering
  ✔ airesource:default/payments-code-shape   owned by group:default/payments
  ✔ airesource:default/api-error-handling    dependency of airesource:default/payments-gateway-integration

Skipped (1)
  ○ airesource:default/growth-testing        outside the component scope

3 selected, 1 skipped
```

### Examples

```bash
# Resolve against the component whose source location is nearest to the current folder
yarn backstage-cli ai resolve

# Machine-readable output
yarn backstage-cli ai resolve --output json
```

## ai skills sync

Install the applicable skills into your coding agents.

```text
Usage: backstage-cli ai skills sync [options]

Options:
  --entity <string>    Component to resolve against (skips git remote detection)
  --agent <string>     Target agent, repeatable (default: detected)
  --global             Install into the user-level skills directories instead of the project
  --dry-run            Print the skills commands without running them
  --instance <string>  Name of the instance to use
  --allow-file-sources Allow skills whose source location is a local directory (file:)
  --verbose            Show the full output of skills while installing
  --hook               Run safely from an agent session start hook
```

Resolves the applicable skills and runs one `skills add` invocation per skill,
using the skill's own tree URL as the source:

```bash
skills add <skill-tree-url> -a <agent> [-a <agent>...] -y [-g]
```

Without `--global`, skills are installed into the project. The module runs
`skills` from the root of the git repository that contains your current
directory, so the skills do not end up in a subdirectory. Outside a git
repository, for example with `--entity`, it uses the current directory.

Without `--global`, the command first fetches each skill from its repository at
the ref in the catalog and compares it with the copy in the skills directory of
each target agent. It installs the skill only into the agents whose copy is
missing or differs, so a skill that changed in its repository, or that you
updated for only one agent, is brought up to date everywhere. A skill that is
up to date is not installed again. A skill whose copies match but that
`skills-lock.json` does not record from the same repository, ref, and
directory, for example after its ref changed in the catalog, is installed again
into every target agent so that the lock file is brought up to date. This needs `git` and network access to the
repository, and the command fails without installing anything when a
repository cannot be fetched. The module does not pass a token to `git`, so a
private repository is fetched with your own git credentials for the host, such
as a credential helper. When a GitHub repository refuses the fetch over HTTPS,
the module tries again over SSH with your SSH keys, like `skills` does. The
comparison follows symlinks in the skill
like `skills` does. It fails for a symlink that leads outside the skill
directory, in the source or in an installed copy, so such a skill can never be
reported as up to date. It also fails for a file that is not a regular file,
such as a device or a named pipe. For the `eve` agent, `skills` rewrites the
front matter of `SKILL.md` when it installs it, so the comparison only looks at
the front matter fields that `eve` keeps and at the text after the front
matter. With `--global`, nothing is compared, and every applicable skill is
installed. With `--dry-run`, nothing is fetched.

Before it installs a skill, the command checks that its source is a single
skill: a directory with a `SKILL.md` directly in it, whose front matter has a
`name` and a `description`. Without both, `skills` would install the skills it
finds in the folders below instead, so the command fails. It then installs the
skill by that name, so that nothing else from the source is installed. This
check also runs with `--global` and `--hook`, for the skills that are about to
be installed.

A skill is installed into a folder named after the `name` in its `SKILL.md`,
and `skills` records installed skills by that name, in `skills-lock.json` for a
project and in its own lock file for `--global`. When two applicable skills
have the same name, the second would replace the first, so the command fails
without installing anything, even when the skills target agents with separate
skills directories. Give each skill a distinct name to fix this.

Only one sync runs at a time in a project. A sync that starts while another one
is running in the same project waits for it to finish, for up to ten minutes,
so that they do not install into the same folders or write `skills-lock.json`
at the same time. The lock is kept in the `.git` directory, and a lock that a
stopped process left behind is taken over after 30 seconds. If a sync loses
its lock because it could not refresh it in time, it stops at once, also
stopping a running installation, and fails. Global syncs are not locked.

The command prints one line per skill as it installs, and a closing summary.
The output of `skills` is hidden unless you pass `--verbose`.

```text
Syncing 2 skill(s) for component:default/payments-service into claude-code
  ✔ api-error-handling
  ✔ payments-code-shape

✔ Installed 2 skill(s) into claude-code, 0 up to date. Start a new agent session to use them.
```

Skills that cannot be installed are reported on standard error with the reason.
If no skill can be installed, the command prints a message and exits
successfully without running `skills`.

### Examples

```bash
# Print the skills commands without running them
yarn backstage-cli ai skills sync --dry-run

# Install for specific agents into your user-level directories
yarn backstage-cli ai skills sync --agent claude-code --agent cursor --global

# Install for a specific component instead of detecting it from git
yarn backstage-cli ai skills sync --entity component:default/my-service
```

### Hook mode

`--hook` is meant to be run by an agent hook, which `ai hooks install` sets up
for you. In this mode the command:

- Always exits successfully. Any error, such as a missing login or an unreachable backend, is reported as short messages on standard error.
- Never starts a login. If you are not signed in, it asks you on standard error to run `backstage-cli auth login`.
- Only installs skills that are not up to date. It installs a skill when `skills-lock.json` has no entry for it with the same repository, ref, and directory, or when its folder is missing from the skills directory of any target agent, for example `.claude/skills` for Claude Code. It does not fetch the installed skills, so it does not notice that a skill changed. The skills that it installs are fetched and checked like in `ai skills sync`, also against the folders of the installed skills, and a skill that fails the check is skipped with a message on standard error.
- Waits for up to 60 seconds for another sync in the same project to finish, and is skipped with a message on standard error when it does not.
- Always installs into the project, and cannot be combined with `--global`.
- Discards the output of `skills` and writes at most one line to standard output, such as `Backstage: installed 2 skill(s) (api-error-handling, payments-code-shape), 1 up to date.`, because agents add the output of session start hooks to the session context. It prints nothing when no skill was installed.

Claude Code stops a hook after 120 seconds, which is the timeout that
`ai hooks install` sets. A large first install can take longer, so run
`ai skills sync` manually once before you rely on the hook.

Because installed skills are skipped, a skill that changed in its repository is
not updated by the hook. Run `ai skills sync` without `--hook` to update the
installed skills. For the same reason, a skill that you updated for one agent
may not be installed again for another agent that still has an older copy. Run
`ai skills sync` without `--hook` to update all agents.

## ai skills status

Show which of the applicable skills are installed in the project.

```text
Usage: backstage-cli ai skills status [options]

Options:
  --entity <string>    Component to resolve against (skips git remote detection)
  --agent <string>     Target agent, repeatable (default: detected)
  --instance <string>  Name of the instance to use
  --allow-file-sources Allow skills whose source location is a local directory (file:)
  --check              Fetch each skill and exit with an error when any skill is missing or differs in any target agent
```

Resolves the applicable skills like `ai skills sync` and compares them with
`skills-lock.json` and the skills directory of each target agent. It does not
change anything. A skill whose repository changed since you installed it still
shows as installed, because the check does not fetch the repository.

With `--check`, the command instead fetches each skill from its repository at
the ref in the catalog, like `ai skills sync`, and compares it with the copy in
the skills directory of each target agent. A skill is reported as missing, or as
out of date for the agents whose copy differs, and the command fails when any
skill is not installed or not up to date. Use `--check` in a script or CI. It
needs `git` and network access to the repository, and fails when a repository
cannot be fetched.

```text
Skill status for component:default/payments-service (claude-code)
  ✔ api-error-handling   installed
  ✖ payments-code-shape  missing

1 installed, 1 missing. Run "ai skills sync" to install them.
```

## ai hooks install

Install a session start hook that runs `ai skills sync --hook` whenever you
start or resume a session with your coding agent.

```text
Usage: backstage-cli ai hooks install [options]

Options:
  --agent <string>     Agent to install the hook for, repeatable (required)
  --instance <string>  Name of the instance the hook uses
  --allow-file-sources Let the hook install skills whose source location is a local directory (file:)
  --dry-run            Print the resulting hook files without writing them
  --verbose            Print the full resulting hook files on a dry run
```

A dry run prints the file it would write, the one command it would add, and how
many other settings in the file stay as they are. Pass `--verbose` to also print
the whole resulting file.

```text
Would write /path/to/repo/.claude/settings.local.json (claude-code, 4 other setting(s) kept as they were)
  SessionStart ✔ backstage-cli ai skills sync --hook --agent claude-code
```

The hook is written to a file in the root of the git repository that contains
your current directory, or in the current directory outside a git repository.
In a linked checkout made with `git worktree`, it is in the root of the main
checkout, because that is where Claude Code reads it from.

| Agent         | File                          | Notes                                                                     |
| ------------- | ----------------------------- | ------------------------------------------------------------------------- |
| `claude-code` | `.claude/settings.local.json` | A personal file that Claude Code does not share with your team.           |
| `codex`       | `.codex/hooks.json`           | Codex asks you to review and trust the hook with `/hooks` before it runs. |

Neither file is meant to be committed, because the hook contains paths that are
specific to your machine. When git does not already ignore the file, the
command adds it to the repository's `.git/info/exclude` and says so, so that the
hook is not committed by accident. It does not change `.gitignore`. Claude Code
only adds `settings.local.json` to your global git excludes when it writes the
file itself. If git already tracks the file, which can be the case for a shared
`.codex/hooks.json`, the command fails without writing anything.

Other agents fail with `hooks are not supported for <agent> yet`, and nothing
is written for any agent in that case. Cursor is not supported, because its
project hooks are meant to be committed and shared within your team.

`--instance` accepts letters, digits, `.`, `_`, and `-`, and cannot start with `-`.

The hook entry runs the same Node.js and CLI binary that ran
`ai hooks install`, by absolute path, with
`ai skills sync --hook --agent <agent>` and the `--instance` you passed. Because
the paths are specific to your machine, do not commit these files, and run
`ai hooks install` again if you move the project's `node_modules`, switch
Node.js versions, or change the CLI location. The command replaces its own entry
when you run it again and keeps all other settings and hooks. It fails without
writing if an existing file is not valid JSON or does not have the expected
shape.

To remove the hook, delete the entry whose command contains
`ai skills sync --hook` from the file.

### Examples

```bash
# Show what would be written
yarn backstage-cli ai hooks install --agent claude-code --dry-run

# Install the hook for Claude Code using a named instance
yarn backstage-cli ai hooks install --agent claude-code --instance production
```

:::warning

A session start hook installs the skills that the catalog selects for you, with
no confirmation, at the start of every session. Everything in
[Security considerations](#security-considerations) applies on every session
instead of only when you run the command. Review the selection with
`ai resolve` first, and only install the hook for catalogs that you trust.

:::

## Local skill sources

A skill can point at a directory on your machine instead of a Git repository,
with a source location of the form `file:<absolute path>`. This lets you write
and test a skill, or run a demo, without publishing the skill first.

```yaml
metadata:
  annotations:
    backstage.io/source-location: file:/home/me/skills/my-skill
```

Local sources are off by default, because anyone who can register catalog
entities can set the annotation, and the path refers to your own machine. Pass
`--allow-file-sources` to `ai resolve`, `ai skills sync`, or `ai hooks install`
to use them. `ai hooks install` adds the flag to the hook command. Without the
flag, `ai resolve` reports these skills as skipped with the reason
`file sources are disabled; pass --allow-file-sources`.

With the flag, the path must be absolute, exist, be a directory, and contain
`SKILL.md` directly. A trailing slash and the `file:///absolute/path` form are
accepted, percent-encoded characters such as `%20` are decoded in both forms,
and symlinks are resolved to the real path, which is what `skills add` receives. Skills that share a directory are installed once. In hook mode, a
local skill is skipped when `skills-lock.json` records it from the same
directory and its folder is present, so edits to the skill are not picked up
by the hook. Run `ai skills sync --allow-file-sources` to install them again.

:::warning

`skills` copies the whole skill directory, including hidden files such as `.env`
(it leaves out only `.git`, `__pycache__`, and `metadata.json`) and follows
symlinks, into `.agents/skills/<name>` or `.claude/skills/<name>` in your
project. A `.env` file, or a symlink to a private key, in the skill directory
therefore ends up in your repository tree, where your agent can read it and
where it can be committed. Keep skill directories free of secrets and add the
installed skills directories to your `.gitignore`. Without `--global`,
`ai skills sync` compares each skill before installing it, and fails for a
skill with a symlink that leads outside its directory, but with `--global` or
`--hook` nothing is compared.

The catalog also decides which directory is installed. Only use
`--allow-file-sources` on machines where you control the paths that the catalog
entries point at.

:::

## How skills are selected

A skill is selected when all of the following are true:

1. **Scope:** the skill is `partOf` the component's system, or it is `ownedBy` the component's owner, one of your groups, or an ancestor group of either.
2. **Agent:** the skill's `spec.agents` is absent or empty, or it contains at least one target agent.
3. **Installable:** the skill has a `backstage.io/source-location` annotation of the form `url:<git tree URL>`, or `file:<absolute path>` with `--allow-file-sources`, that points at a directory containing `SKILL.md`. See [Making skills installable](../../ai/ai-in-the-catalog.md#making-skills-installable).

Skills that fail a check are reported as skipped, with the reason.

The module also follows `dependsOn` relations from every selected skill and
adds the referenced skills transitively. Dependencies are added even when they
are outside the scope match, but the agent and installable checks still apply
to them.

Each selected skill is installed with its own `skills add` invocation that uses
the skill's source location. A repository with several selected skills is
therefore fetched once per skill. Skills that share the same source location
are installed once.

## Security considerations

`ai skills sync` installs skills without asking for confirmation. Skills are
instructions that your coding agent follows, so treat the catalog as a trusted
source of them:

- Anyone who can register an `AiResource` that is owned by a widely shared group, such as an ancestor group of many teams, or that is `partOf` a system, gets that skill installed for every matching user who runs the command.
- Ownership and system membership are declared in the catalog and are not verified against the skill's source repository.
- Review what would be installed with `ai resolve` or `ai skills sync --dry-run` before you sync.
- Control who can register catalog locations and entities, for example with catalog location allow lists and permissions.

## Agent IDs

The module uses `skills` agent IDs, such as `claude-code`, `codex`, and
`cursor`, both for `--agent` and as the values of `spec.agents` in `AiResource`
entities.

Each skill is copied into the skills directory of every agent that it applies to. Agents that share a skills directory, such as `codex` and `cursor`, which both use `.agents/skills`, cannot be separated, so a skill installed for one of them is available to the others as well.

When you do not pass `--agent`, the module detects the current agent from
environment variables that the agent vendors document:

- `CLAUDECODE` for Claude Code
- `CURSOR_AGENT` for Cursor

Codex does not set a documented variable, so pass `--agent codex`. If no agent
is detected, the command fails and asks you to pass `--agent`.

## Errors

- If you are not logged in, or the token was rejected, the command fails with a message pointing to `backstage-cli auth login`.
- If there is no git remote or no matching component, the command fails with a message suggesting `--entity`.
- If `skills add` exits with a non-zero code, the command reports which skill failed, continues with the remaining skills, and exits with a non-zero code at the end.

## Supported `skills` version

This module pins `skills` to version 1.7.0 and runs it from its own
dependencies, so the `skills` package itself is not downloaded when you run the
command. The module depends on how the `skills add` command parses GitHub and
GitLab tree URLs and on its `-a`, `--skill`, `-y`, and `-g` flags. Other versions are not
supported.

### Telemetry

`skills` can report anonymous usage telemetry, which may include the source
repository path, the skill names, and the target agents. To keep private
repository details out of it, the module runs `skills` with
`DISABLE_TELEMETRY=1` by default. If you already set `DISABLE_TELEMETRY` in your
environment, your value is used instead. To opt in to telemetry, set
`DISABLE_TELEMETRY` to an empty string.

### GitHub Enterprise

`skills` only recognizes tree URLs on a GitHub Enterprise host when the
`GH_HOST` environment variable matches that host. For these sources the module
sets `GH_HOST` for that one invocation only. Unless your own `GH_HOST` is that
host, the invocation does not receive `GITHUB_TOKEN`, `GH_TOKEN`,
`GH_ENTERPRISE_TOKEN`, or `GITHUB_ENTERPRISE_TOKEN`, so that a source location
in the catalog cannot send your tokens to another host. `skills` then uses your
git credentials and `gh` login for that host.

### GitHub Enterprise and GitLab hosts

A source location on a host other than github.com is read as a GitLab URL when
it has the `/-/tree/` form, and as a GitHub Enterprise URL otherwise. A URL
can have both forms, for example a GitHub Enterprise skill in a folder named
`-` with a subfolder named `tree`. To read such a URL, the module uses what it
knows about the host:

- github.com and the host in your `GH_HOST` environment variable are GitHub hosts, because `skills` reads tree URLs on those hosts as GitHub URLs.
- gitlab.com is a GitLab host.
- The hosts of the `integrations.github` and `integrations.gitlab` entries in the `app-config.yaml` and `app-config.local.yaml` files in the root of your repository are GitHub and GitLab hosts. A host that is listed under both is not known.

A skill whose source location can be read in both forms on a host that is not
known is skipped, with a reason that asks you to add the host to your
integrations or to set `GH_HOST`. A source location on a known GitLab host must
use the `/-/tree/` form.

`skills` reads any URL that contains `github.com/<owner>/<repo>` as a GitHub
URL, so a GitLab source location that contains it, in its host name or in its
path, is skipped.

## Limitations

- Skills that were synced earlier are never removed, even if they no longer apply. Use `skills remove` to remove them.
- Rules are not handled. Only skills are installed.
- Source locations must use `https:`. Skills with a plain `http:` source location are skipped, so that they cannot be changed in transit.
- Skills with a ref that contains `/`, GitHub Enterprise hosts with a port, and refs or paths that contain `#`, `?`, or `\` are skipped.
- Source locations without the GitLab `/-/` form must have exactly an `owner/repo` path before `/tree/`. GitLab sources in nested groups need the `/-/tree/` form. See [GitHub Enterprise and GitLab hosts](#github-enterprise-and-gitlab-hosts) for URLs that could be read in both forms.
- Components are matched through source locations in the GitHub `/tree/` or GitLab `/-/tree/` form. For other hosts, or when the source location is longer than 200 characters, pass `--entity`.
