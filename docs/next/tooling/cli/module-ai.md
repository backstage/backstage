> For the complete documentation index, see [llms.txt](/llms.txt)

# AI Module

> Experimental CLI module that resolves which AI skills from your Backstage catalog apply to your repository.

The AI module (`@backstage/cli-module-ai`) is an experimental CLI module. It
resolves which `AiResource` skills from your Backstage catalog apply to the
repository you are working in. Use `backstage-cli ai resolve` to see which
skills apply, and why.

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
  --output <string>    Output format: human (default), json
  --instance <string>  Name of the instance to use
  --allow-file-sources Allow skills whose source location is a local directory (file:)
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

## How skills are selected

A skill is selected when all of the following are true:

1. **Scope:** the skill is `partOf` the component's system, or it is `ownedBy` one of the component's owners, one of your groups, an ancestor group of either, or by you.
2. **Agent:** the skill's `spec.agents` is absent or empty, or it contains at least one target agent.
3. **Installable:** the skill has a `backstage.io/source-location` annotation of the form `url:<git tree URL>`, or `file:<absolute path>` with `--allow-file-sources`, whose URL is well formed. For `file:` sources the directory must contain `SKILL.md`; `url:` sources are not fetched or checked remotely.

Skills that fail a check are reported as skipped, with the reason. An entity
that is not a skill `AiResource` is reported as skipped with the reason `not a
skill`.

The module also follows `dependsOn` relations from every selected skill and
adds the referenced skills transitively. Dependencies are added even when they
are outside the scope match, but the agent and installable checks still apply
to them.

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

- Rules are not handled; only skills are resolved.
- Source locations must use `https:`. Skills with a plain `http:` source location are skipped, so that they cannot be changed in transit.
- Refs that contain `/` cannot be told apart from the path in a tree URL, so the first segment after `tree` is read as the ref. A source location such as `.../tree/release/1.x/skills/a` is read as the ref `release`, not `release/1.x`. Use a ref without a slash in source locations. A ref that contains an encoded slash, such as `release%2F1.x`, is skipped.
- Skills on GitHub Enterprise hosts with a port, and with refs or paths that contain `#`, `?`, or `\`, are skipped.
- Source locations without the GitLab `/-/` form must have exactly an `owner/repo` path before `/tree/`. GitLab sources in nested groups need the `/-/tree/` form. See [GitHub Enterprise and GitLab hosts](#github-enterprise-and-gitlab-hosts) for URLs that could be read in both forms.
