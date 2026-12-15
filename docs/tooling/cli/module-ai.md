> For the complete documentation index, see [llms.txt](/llms.txt)

# AI Module

> Experimental CLI module that resolves which AI skills from your Backstage catalog apply to your repository, installs them into your coding agents, reports which are installed, and keeps them in sync with a session start hook.

The AI module (`@backstage/cli-module-ai`) is an experimental CLI module. It
resolves which `AiResource` skills from your Backstage catalog apply to the
repository you are working in, and installs them into your coding agents. Use
`backstage-cli ai resolve` to see which skills apply, and why,
`backstage-cli ai skills sync` to install them, and
`backstage-cli ai skills status` to see which of them are installed. Use
`backstage-cli ai hooks install` to keep them in sync at the start of every
agent session.

## Installation

This module is not part of `@backstage/cli-defaults`. Add it to your root
`package.json` and the CLI discovers it automatically. Installing any CLI module
in the root disables the CLI's built-in fallback to the default modules, so make
sure `@backstage/cli-defaults`, or the individual modules you rely on, are also
declared in your root `package.json`:

```bash title="From your root directory"
yarn add --dev @backstage/cli-defaults @backstage/cli-module-ai
```

## Prerequisites

The module requires:

- A signed-in session on your Backstage instance, created with [`auth login`](https://backstage.io/docs/tooling/cli/module-auth.md#auth-login).
- A catalog backend that has the AI model module installed. See [AI in the Catalog](https://backstage.io/docs/ai/ai-in-the-catalog.md).
- Node.js 22.20 or later for `ai skills sync`, because `skills` requires it. The command fails before installing anything on an older version, and `--dry-run` works on any version.
- A git `origin` remote and a catalog component for the current folder, or the `--entity` option. See [How the component is found](#how-the-component-is-found).

## How the component is found

Without `--entity`, the commands look for the component in the repository of
the git `origin` remote:

1. The nearest `catalog-info.yaml` from the current folder up to the repository root is used. The file must declare exactly one `Component`. If it declares none or several, the command fails and asks you to pass `--entity`.
2. That component is fetched from the catalog by its entity ref.
3. The catalog entity must have been registered from that same file. Its `backstage.io/managed-by-location` annotation, which entities cannot set themselves, must be exactly `url:<repository URL>/blob/<default branch>/<path of the file in the repository>`, or the same with `tree` instead of `blob`. On GitLab, `-/blob` and `-/tree` are accepted too. Percent-encoded paths and branch names are compared by their decoded value. The default branch is read from `origin/HEAD`. If it is not set, run `git remote set-head origin --auto`.

If any step fails, the command fails with an error that says which one, and
suggests `--entity`.

Pass `--entity` to skip this lookup and choose the component yourself. The
entity must be a Component.

## ai resolve

Show which catalog skills apply to the current repository, and why.

```text
Usage: backstage-cli ai resolve [options]

Options:
  --entity <string>    Component to resolve against (skips the catalog-info.yaml lookup)
  --agent <string>     Target agent, repeatable (default: detected)
  --instance <string>  Name of the instance to use
  --allow-file-sources Allow skills whose source location is a local directory (file:)
  --output <string>    Output format: human (default), json
```

Prints the resolved component, its owner and system, your groups and their
ancestor groups, and every candidate skill with whether it was selected and
why. Use it to debug skill selection.

Every skill in the catalog is listed, selected or skipped, so that a skill
that did not apply is explained rather than silently missing. When the
component has several owners, only the first is shown in the output, but all
of them count for the selection.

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
  ✔ airesource:default/api-error-handling    dependency of airesource:default/payments-code-shape
  ✔ airesource:default/commenting-standards  owned by group:default/engineering
  ✔ airesource:default/payments-code-shape   owned by group:default/payments

Skipped (1)
  ○ airesource:default/growth-testing        outside the component scope

3 selected, 1 skipped
```

### Examples

```bash
# Resolve against the component in the nearest catalog-info.yaml
yarn backstage-cli ai resolve

# Machine-readable output
yarn backstage-cli ai resolve --output json
```

With `--output json`, the same result is printed as JSON. Refs in `decisions`
are normalized entity refs, while `ownershipRefs` keeps the case of the
identity claims.

## ai skills sync

Install the applicable skills into your coding agents.

```text
Usage: backstage-cli ai skills sync [options]

Options:
  --entity <string>    Component to resolve against (skips the catalog-info.yaml lookup)
  --agent <string>     Target agent, repeatable (default: detected)
  --global             Install into the user-level skills directories instead of the project
  --dry-run            Print the pending skills commands without running them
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

Without `--global`, the command trusts `skills-lock.json` and does not compare
installed skills with their source. A skill is installed into the agents whose
skills directory, for example `.claude/skills` for Claude Code, does not have
the skill folder, or for which `skills-lock.json` has no entry from the same
repository, ref, and directory, for example after the ref changed in the
catalog. Other skills are left alone and reported as up to date. A skill that
changed in its repository at the same ref is therefore not updated. To update
it, run `skills remove` for it and sync again. With `--global`, every
applicable skill is installed again, because the global lock file is not read.
With `--dry-run`, nothing is fetched or installed.

Before it installs a skill, the command fetches that skill from its repository
at the ref in the catalog and checks that its source is a single skill: a
directory with a `SKILL.md` directly in it, whose front matter has a `name` and a
`description`. Without both, `skills` would install the skills it finds in the
folders below instead, so the command skips it with an error. It then installs
each valid skill by that name, so that nothing else from the source is
installed. Skills that are up to date are not fetched. This needs `git` and
network access to the repository, and skills that cannot be fetched are skipped
with an error while other valid skills are installed. The module does not pass
a token to `git`, so a private repository is fetched with your own git
credentials for the host, such as a credential helper. When a GitHub
repository refuses the fetch over HTTPS, the module tries to clone it with
your `gh` login, and then over SSH with your SSH keys, like
`skills` does. The same token rules as for the installation apply to `gh`. A
skill that is marked `metadata.internal` in its `SKILL.md` is skipped with an
error, because `skills` only installs it when `INSTALL_INTERNAL_SKILLS` is set
to `1` or `true`. The check follows
symlinks in the skill like `skills` does, and fails for a symlink that leads
outside the skill directory, or for a file that is not a regular file, such as a
device or a named pipe. It also runs with `--global` and `--hook`, for the
skills that are about to be installed.

The skill is installed from the same commit that was checked, so a ref that
moves while the command runs cannot install something different from what was
checked. `skills-lock.json` still records the ref from the catalog.

In a project, the command fails without installing anything when the skills
directory of a target agent, a directory above it inside the project such as
`.claude`, `skills-lock.json`, or the folder of a skill is a symlink, because
installing would delete or overwrite files outside the repository. Replace the
symlink with a regular file or directory. This does not apply to `--global`.

A skill is installed into a folder named after the `name` in its `SKILL.md`,
and `skills` records installed skills by that name, in `skills-lock.json` for a
project and in its own lock file for `--global`. When two applicable skills
have the same name, the second would replace the first, so the command fails
without installing anything, even when the skills target agents with separate
skills directories. Give each skill a distinct name to fix this.

The command prints one line per skill as it installs, and a closing summary.
The output of `skills` is hidden unless you pass `--verbose`.

```text
Syncing 2 skill(s) for component:default/payments-service into claude-code
  ✔ api-error-handling
  ✔ payments-code-shape

✔ Installed 2 skill(s) into claude-code, 0 up to date. Start a new agent session to use them.
```

Skills that fail their checks or installation are reported on standard error. The
command continues installing valid skills and exits with an error if any check or
installation failed. If no skills apply, it exits successfully without running
`skills`.

A **project** dry run lists only skills that need installation; a global dry
run lists all applicable skills, because the global lock file is not read.
The displayed `--skill` value is a placeholder; the name is resolved after
fetching the source during installation, and the placeholder note goes to
standard error. When a project dry run finds nothing to do, it says that
everything is up to date.

### Examples

```bash
# Print pending skills commands without fetching or installing them
yarn backstage-cli ai skills sync --dry-run

# Install for specific agents into your user-level directories
yarn backstage-cli ai skills sync --agent claude-code --agent cursor --global

# Install for a specific component instead of detecting it from git
yarn backstage-cli ai skills sync --entity component:default/my-service
```

### Hook mode

`--hook` is meant to be run by an agent session start hook. Use
[`ai hooks install`](#ai-hooks-install) to set up that hook for Claude Code or
Codex, or configure your agent to run `backstage-cli ai skills sync --hook`
yourself. In this mode the command:

- Always exits successfully. Any error, such as a missing login or an
  unreachable backend, is reported as short messages on standard error.
- Never starts a login. If you are not signed in, it asks you on standard error
  to run `backstage-cli auth login`.
- Only installs skills that are not up to date, the same way as
  `ai skills sync` without `--global`. The skills that it installs are fetched
  and checked like in `ai skills sync`, also against the folders of the
  installed skills, and a skill that fails the check is skipped with a message
  on standard error.
- Always installs into the project, and cannot be combined with `--global`.
- Discards the output of `skills` and writes at most one line to standard
  output, such as
  `Backstage: installed 2 skill(s) (api-error-handling, payments-code-shape), 1 up to date.`,
  because agents add the output of session start hooks to the session context.
  It prints nothing when no skill was installed.
- Prints the summary as JSON when Claude Code is the only target agent. The
  `hookSpecificOutput` object has `additionalContext` set to the summary line
  and `reloadSkills` set to `true`, so that Claude Code loads the installed
  skills in the same session instead of the next one. Other agents get the
  plain text line.

Agents stop a hook that runs for too long. The hook that `ai hooks install`
writes has a timeout of 120 seconds. A large first install can take longer, so
run `ai skills sync` manually once before you rely on the hook.

## ai skills status

Show which of the applicable skills are installed in the project.

```text
Usage: backstage-cli ai skills status [options]

Options:
  --entity <string>    Component to resolve against (skips the catalog-info.yaml lookup)
  --agent <string>     Target agent, repeatable (default: detected)
  --instance <string>  Name of the instance to use
  --allow-file-sources Allow skills whose source location is a local directory (file:)
  --check              Exit with an error when any skill is not installed for every target agent
```

Resolves the applicable skills like `ai skills sync` and compares them with
`skills-lock.json` and the skills directory of each target agent. It does not
change anything and does not fetch the skills, so a skill whose repository
changed since you installed it still shows as installed. It reports project
installs only; skills installed with `ai skills sync --global` are out of
scope. Skills that are not applicable are reported on standard error with the
reason, like `ai skills sync`.

With `--check`, the command fails when any skill is not installed for every
target agent, and names the skills that are missing. When no skills apply, or
when all of them are skipped, `--check` passes. The command then prints
`No applicable skills.` to standard output, and the reason for each skipped skill
to standard error. Use `--check` in a script or CI, where no coding agent can be detected and `--agent` must be
passed explicitly:

```bash
# Fail when a skill is missing for the target agent
yarn backstage-cli ai skills status --agent claude-code --check
```

```text
Skill status for component:default/payments-service (claude-code)
  ✔ api-error-handling   installed
  ✖ payments-code-shape  missing (claude-code)

1 installed, 1 missing. Run "ai skills sync" to install them.
```

## ai hooks install

Install a session start hook that runs `ai skills sync --hook` whenever you
start or resume a session with your coding agent. This command supports POSIX
platforms only; it fails with an error on Windows, also with `--dry-run`.

```text
Usage: backstage-cli ai hooks install [options]

Options:
  --agent <string>     Agent to install the hook for, repeatable (required)
  --instance <string>  Name of the instance the hook uses
  --allow-file-sources Let the hook install skills whose source location is a local directory (file:)
  --dry-run            Print the resulting hook files without writing them
  --verbose            Print the full resulting hook files (dry run only)
```

A dry run prints the file it would write, the one command it would add, and how
many top-level settings in the file stay as they are. It performs the same
validation as a real run, including the refusal of tracked files, but writes
nothing and does not check or update the `.git/info/exclude` list. Pass
`--verbose` to also print the whole resulting file.

```text
Would write /path/to/repo/.claude/settings.local.json (claude-code, 4 top-level settings kept)
  SessionStart ✔ backstage-cli ai skills sync --hook --agent claude-code
```

The command must run inside a Git repository and writes the hook to its root;
it fails with an error elsewhere. In a linked `git worktree`, Claude Code reads
personal settings from the main checkout, so its hook is written there. Codex's
hook is written to the working tree's own repository root.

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
`.codex/hooks.json`, or the check itself cannot run, for example because git
is missing or the repository is unusable, the command fails without writing
anything.

The command also fails without writing anything when the agent's directory in
the repository, such as `.claude` or `.codex`, is a symlink or resolves outside
the repository, because git cannot tell that a file behind a symlinked
directory is not tracked. Replace the symlink with a regular directory.

Other agents fail with `hooks are not supported for <agent> yet`, and nothing
is written for any agent in that case. Cursor is not supported, because its
project hooks are meant to be committed and shared within your team.

`--instance` accepts letters, digits, `.`, `_`, and `-`, and cannot start with `-`.

The hook entry has a timeout of 120 seconds, after which the agent stops it.
It runs the same Node.js and CLI binary that ran
`ai hooks install`, by absolute path, with
`ai skills sync --hook --agent <agent>` and the `--instance` you passed. Because
the paths are specific to your machine, do not commit these files, and run
`ai hooks install` again if you move the project's `node_modules`, switch
Node.js versions, or change the CLI location. The command replaces its own entry
when you run it again and keeps all other settings and hooks. It rewrites the
settings file as two-space-indented JSON. It fails without
writing if an existing file is not valid JSON or does not have the expected
shape. When several agents are installed and writing fails partway through,
the error names the agents in `Already installed:`; run the command again to
finish.

To remove the hook, delete the entry whose command contains
`ai skills sync --hook --agent <agent>` from the file, with `claude-code` or
`codex` as the agent.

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
`--allow-file-sources` to `ai resolve`, `ai skills sync`, `ai skills status`, or
`ai hooks install` to use them. `ai hooks install` adds the flag to the hook
command. Without the
flag, `ai resolve` reports these skills as skipped with the reason
`file sources are disabled; pass --allow-file-sources`.

With the flag, the path must be absolute, exist, be a directory, and contain
`SKILL.md` directly. A trailing slash and the `file:///absolute/path` form are
accepted, percent-encoded characters such as `%20` are decoded in both forms,
and symlinks are resolved to the real path, which is what `skills add`
receives. Skills that share a directory are installed once. A local skill is
skipped when `skills-lock.json` records it from the same directory and its
folder is present, so edits to the skill are not picked up. Run `skills remove`
for it and sync again with `--allow-file-sources` to install it again.

:::warning

`skills` copies the whole skill directory, including hidden files such as `.env`
(it leaves out only `.git`, `__pycache__`, and `metadata.json`) and follows
symlinks, into `.agents/skills/<name>` or `.claude/skills/<name>` in your
project. A `.env` file, or a symlink to a private key, in the skill directory
therefore ends up in your repository tree, where your agent can read it and
where it can be committed. Keep skill directories free of secrets and add the
installed skills directories to your `.gitignore`. `ai skills sync` fails for a
skill with a symlink that leads outside its directory, but it does not look for
secrets.

The catalog also decides which directory is installed. Only use
`--allow-file-sources` on machines where you control the paths that the catalog
entries point at.

:::

## How skills are selected

A skill is selected when all of the following are true:

1. **Scope:** the skill is `partOf` the component's system, or it is `ownedBy` one of the component's owners, one of your groups, an ancestor group of either, or by you.
2. **Agent:** the skill's `spec.agents` is absent or empty, or it contains at least one target agent.
3. **Installable:** the skill has a `backstage.io/source-location` annotation of the form `url:<git tree URL>`, or `file:<absolute path>` with `--allow-file-sources`, whose URL is well formed. For `file:` sources the directory must contain `SKILL.md`. `ai resolve` and `ai skills status` do not fetch or check `url:` sources remotely; `ai skills sync` fetches them and checks the `SKILL.md` before it installs a skill. See [Making skills installable](https://backstage.io/docs/ai/ai-in-the-catalog.md#making-skills-installable).

Skills that fail a check are reported as skipped, with the reason. An entity
that is not a skill `AiResource` is reported as skipped with the reason `not a
skill`.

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

When you do not pass `--agent`, the module detects the current agent from
environment variables that the agent vendors document:

- `CLAUDECODE` for Claude Code
- `CURSOR_AGENT` for Cursor

A variable only counts as present when it is set to `1`.

Codex does not set a documented variable, so pass `--agent codex`. If no agent
is detected, the command fails and asks you to pass `--agent`.

## Errors

- If you are not logged in, or the token was rejected, the command fails with a message pointing to `backstage-cli auth login`.
- If there is no git remote, no `catalog-info.yaml`, or the component was not registered from it on the default branch, the command fails with a message suggesting `--entity`.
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

## GitHub Enterprise and GitLab hosts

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
URL, so a source location on a host other than github.com that contains it is
skipped. On a GitHub Enterprise host, only a match in the host name or in the
repository counts.

## Limitations

- Skills that were synced earlier are never removed, even if they no longer apply. Use `skills remove` to remove them.
- Installed skills are not compared with their source, so a skill that changed at the same ref is not updated until you remove it and sync again.
- Syncs are not locked. Two syncs that run at the same time in a project, for example a session start hook and `ai skills sync`, can install into the same folders and write `skills-lock.json` at the same time, and one of them can fail or leave a skill half installed. Run `ai skills sync` again to repair it.
- A skill from a `file:` source is installed from its directory, which is read again after it is checked, so a change to the directory between the two is installed without having been checked.
- Rules are not handled. Only skills are installed.
- Source locations must use `https:`. Skills with a plain `http:` source location are skipped, so that they cannot be changed in transit.
- Refs that contain `/` cannot be told apart from the path in a tree URL, so the first segment after `tree` is read as the ref. A source location such as `.../tree/release/1.x/skills/a` is read as the ref `release`, not `release/1.x`. Use a ref without a slash in source locations. A ref that contains an encoded slash, such as `release%2F1.x`, is skipped.
- Skills on GitHub Enterprise hosts with a port, and with refs or paths that contain `#`, `?`, or `\`, are skipped.
- Source locations without the GitLab `/-/` form must have exactly an `owner/repo` path before `/tree/`. GitLab sources in nested groups need the `/-/tree/` form. See [GitHub Enterprise and GitLab hosts](#github-enterprise-and-gitlab-hosts) for URLs that could be read in both forms.
