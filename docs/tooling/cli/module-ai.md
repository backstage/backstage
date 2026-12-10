---
id: module-ai
title: AI Module
description: CLI commands for installing the AI skills from your Backstage catalog.
---

The AI module (`@backstage/cli-module-ai`) is planned to resolve which
`AiResource` skills apply to the repository you are working in and install them
into your coding agents using [`skills.sh`](https://github.com/vercel-labs/skills).
The module does not register any commands yet.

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

Before using the AI commands you need:

- A signed-in session on your Backstage instance, created with [`auth login`](./module-auth.md#auth-login).
- A catalog backend that has the AI model module installed and supports `$contains` predicate queries on entity relations. See [AI in the Catalog](../../ai/ai-in-the-catalog.md).
- A git `origin` remote and a catalog component for the current folder, or the `--entity` option. See [How the component is found](#how-the-component-is-found).

## How the component is found

Without `--entity`, the commands look for the component in the repository of
the git `origin` remote:

1. The nearest `catalog-info.yaml` from the current folder up to the repository root is used. The file must declare exactly one `Component`. If it declares none or several, the command fails and asks you to pass `--entity`.
2. That component is fetched from the catalog by its entity ref.
3. The catalog entity must have been registered from that same file. Its `backstage.io/managed-by-location` annotation, which entities cannot set themselves, must be exactly `url:<repository URL>/blob/<default branch>/<path of the file in the repository>`, or the same with `tree` instead of `blob`. On GitLab, `-/blob` and `-/tree` are accepted too. Percent-encoded paths and branch names are compared by their decoded value. The default branch is read from `origin/HEAD`. If it is not set, run `git remote set-head origin --auto`.

If any step fails, the command fails with an error that says which one, and
suggests `--entity`.

Pass `--entity` to skip this lookup and choose the component yourself.

## ai resolve

Show which catalog skills apply to the current repository, and why.

```text
Usage: backstage-cli ai resolve [options]

Options:
  --entity <string>    Component to resolve against (skips the catalog-info.yaml lookup)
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
# Resolve against the component in the nearest catalog-info.yaml
yarn backstage-cli ai resolve

# Machine-readable output
yarn backstage-cli ai resolve --output json
```

## How skills are selected

A skill is selected when all of the following are true:

1. **Scope:** the skill is `partOf` the component's system, or it is `ownedBy` the component's owner, one of your groups, or an ancestor group of either.
2. **Agent:** the skill's `spec.agents` is absent or empty, or it contains at least one target agent.
3. **Installable:** the skill has a `backstage.io/source-location` annotation of the form `url:<git tree URL>`, or `file:<absolute path>` with `--allow-file-sources`, whose URL is well formed. For `file:` sources the directory must contain `SKILL.md`; `url:` sources are not fetched or checked remotely.

Skills that fail a check are reported as skipped, with the reason.

The module also follows `dependsOn` relations from every selected skill and
adds the referenced skills transitively. Dependencies are added even when they
are outside the scope match, but the agent and installable checks still apply
to them.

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
- If there is no git remote, no `catalog-info.yaml`, or the component was not registered from it on the default branch, the command fails with a message suggesting `--entity`.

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
URL, so a source location on a host other than github.com that contains it, in its host name or in its
path, is skipped.

## Limitations

- Syncs are not locked. Two syncs that run at the same time in a project, for example a session start hook and `ai skills sync`, can install into the same folders and write `skills-lock.json` at the same time, and one of them can fail or leave a skill half installed. Run `ai skills sync` again to repair it.
- The check fetches a skill separately from `skills add`, which fetches it again, so a source that changes between the two is installed without having been checked.
- Rules are not handled. Only skills are installed.
- Source locations must use `https:`. Skills with a plain `http:` source location are skipped, so that they cannot be changed in transit.
- Skills with a ref that contains `/`, GitHub Enterprise hosts with a port, and refs or paths that contain `#`, `?`, or `\` are skipped.
- Source locations without the GitLab `/-/` form must have exactly an `owner/repo` path before `/tree/`. GitLab sources in nested groups need the `/-/tree/` form. See [GitHub Enterprise and GitLab hosts](#github-enterprise-and-gitlab-hosts) for URLs that could be read in both forms.
