> For the complete documentation index, see [llms.txt](/llms.txt)

# AI in the Software Catalog

> How to model AI-related resources in the Backstage Software Catalog, including AiResource entities, MCP server APIs, and their relationships.

Backstage has catalog entity types for modeling AI-related resources alongside your other software components. You can track ownership, lifecycle, and relationships for AI skills, governance rules, and MCP servers the same way you do for the rest of your catalog.

All entities described on this page use the standard [metadata fields](https://backstage.io/docs/features/software-catalog/descriptor-format.md#common-to-all-kinds-the-metadata) such as `name`, `description`, `tags`, `annotations`, and `labels`.

## Installation

Both the `AiResource` entity kind and the `mcp-server` API type are provided by the `@backstage/plugin-catalog-backend-module-ai-model` module. Add it to your backend:

```bash title="From your root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-ai-model
```

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
// ...
backend.add(import('@backstage/plugin-catalog-backend-module-ai-model'));
// ...
backend.start();
```

## AiResource Entity Kind

The `AiResource` entity kind represents contextual information consumed by AI coding tools, such as skills and governance rules, along with the plugins and marketplaces used to package and distribute them. The `spec.type` field determines which additional spec fields are available.

### Skill

Skills are reusable contextual knowledge for AI coding tools.

```yaml
apiVersion: backstage.io/v1alpha1
kind: AiResource
metadata:
  name: frontend-design
  description: Skill for creating production-grade frontend interfaces
spec:
  type: skill
  lifecycle: production
  owner: ai-platform-team
  system: ai-tooling
  disciplines:
    - web
  categories:
    - framework
  agents:
    - claude-code
  dependsOn:
    - airesource:default/base-coding-standards
  allowedTools: Read Edit Bash(git:*)
  license: Apache-2.0
  compatibility: Node.js 20+, macOS/Linux
```

Skill-specific fields:

- `disciplines` (optional): A list of disciplines the skill applies to, such as `web` or `backend`.
- `categories` (optional): A list of categories for organizing skills.
- `agents` (optional): A list of AI agents the skill is designed for.
- `dependsOn` (optional): References to other `AiResource` entities this skill depends on.
- `allowedTools` (optional): A space-separated list of tools the skill is pre-approved to use, such as `Read Edit Bash(git:*)`, as defined by the [Agent Skills specification](https://agentskills.io).
- `license` (optional): An [SPDX license identifier](https://spdx.org/licenses/), such as `MIT` or `Apache-2.0`, or a free-text license for the skill content.
- `compatibility` (optional): The environment the skill needs, such as required products, system packages, or network access. At most 500 characters.

### Rule

Rules define constraints and governance policies for AI coding tools.

```yaml
apiVersion: backstage.io/v1alpha1
kind: AiResource
metadata:
  name: no-direct-db-access
  description: Prevent AI tools from generating direct database queries
spec:
  type: rule
  lifecycle: production
  owner: platform-team
  category: security
  rationale: All database access must go through the service layer to maintain audit trails
  disciplines:
    - backend
```

Rule-specific fields:

- `category` (required): The category of the rule, such as `security` or `quality`.
- `rationale` (required): An explanation of why the rule exists.
- `disciplines` (optional): A list of disciplines the rule applies to.

### Plugin

Plugins package a set of skills so they can be distributed and installed as a unit, following the plugin pattern used by AI coding tools such as Claude Code, Codex, and Cursor.

```yaml
apiVersion: backstage.io/v1alpha1
kind: AiResource
metadata:
  name: code-review-plugin
  description: A plugin for automated code review
spec:
  type: plugin
  lifecycle: production
  owner: team-developer-tools
  system: ai-tooling
  skills:
    - airesource:default/typescript-best-practices
    - airesource:default/security-review
  version: '1.0.0'
```

Plugin-specific fields:

- `skills` (required): References to the `AiResource` skill entities that the plugin contains.
- `version` (optional): The version of the plugin, such as `1.0.0`.

### Marketplace

Marketplaces are curated registries of plugins that teams can discover and install from.

```yaml
apiVersion: backstage.io/v1alpha1
kind: AiResource
metadata:
  name: company-ai-tools
  description: Company marketplace for AI coding tools
spec:
  type: marketplace
  lifecycle: production
  owner: ai-platform-team
  system: ai-tooling
  plugins:
    - airesource:default/code-review-plugin
    - airesource:default/testing-plugin
  version: '1.0.0'
```

Marketplace-specific fields:

- `plugins` (required): References to the `AiResource` plugin entities available in the marketplace.
- `version` (optional): The version of the marketplace, such as `1.0.0`.

Together, marketplaces, plugins, and skills form a hierarchy: a marketplace lists plugins, and each plugin lists the skills it contains.

### Base Fields

All `AiResource` entities share these spec fields regardless of type:

- `type` (required): The type of AI resource. Supported values are `skill`, `rule`, `plugin`, and `marketplace`. Any other string is accepted, but only the base fields are validated for it.
- `lifecycle` (required): The lifecycle stage of the resource, such as `experimental` or `production`.
- `owner` (required): A reference to the owning entity, typically a group or user.
- `system` (optional): A reference to the system this resource belongs to.

### Relations

The catalog creates these relations from `AiResource` spec fields. References without a kind default to the kind shown, and references without a namespace use the namespace of the entity.

| Field            | Applies to    | Relation    | Reverse relation | Default kind |
| ---------------- | ------------- | ----------- | ---------------- | ------------ |
| `spec.owner`     | All types     | `ownedBy`   | `ownerOf`        | `Group`      |
| `spec.system`    | All types     | `partOf`    | `hasPart`        | `System`     |
| `spec.dependsOn` | `skill`       | `dependsOn` | `dependencyOf`   | `AiResource` |
| `spec.skills`    | `plugin`      | `hasPart`   | `partOf`         | `AiResource` |
| `spec.plugins`   | `marketplace` | `hasPart`   | `partOf`         | `AiResource` |

`spec.owner` accepts `Group` and `User` references. The other reference fields accept only the default kind.

### Accessing Skill and Rule Content

The actual content of skills and rules is not stored in the entity spec. Instead, it is referenced through the standard `backstage.io/source-location` annotation. What the annotation points at depends on the type:

- For a `skill`, point it at the directory that contains the `SKILL.md` file, not at the file itself. This is what the CLI module can install. See [Making skills installable](#making-skills-installable).
- For a `rule`, point it at the rule file.

### Making skills installable

The `@backstage/cli-module-ai` CLI module installs the skills that apply to a repository into your coding agents. See the [AI module](https://backstage.io/docs/tooling/cli/module-ai.md) for usage. For a skill entity to be installable, it must meet these requirements:

- The `backstage.io/source-location` annotation has the form `url:<git tree URL>`, for example `url:https://github.com/acme/skills/tree/main/skills/frontend-design`, and points at the directory that contains the `SKILL.md` file, not at the file itself or the repository root.
- To install a skill from a directory on your own machine, for example while you develop it, use `file:<absolute path to the skill directory>` instead. Local sources are skipped unless the command is run with `--allow-file-sources`. The whole directory is copied, including hidden files and the content of symlinks, so keep it free of secrets. See [Local skill sources](https://backstage.io/docs/tooling/cli/module-ai.md#local-skill-sources).
- The directory must contain `SKILL.md` directly, with a `name` and a `description` in its front matter. Otherwise the CLI module does not install the skill, because `skills` would install the skills that it finds in the folders below instead. The installed skill takes its name from the `SKILL.md` front matter, so the directory name does not need to match `metadata.name`.
- The ref in the URL cannot contain `/`. Skills with such a ref are skipped.
- The skill is `partOf` the component's system, or is owned by one of the component's owners, by one of the signed-in user's groups, or by an ancestor group of the component's owner or of those groups. See [How skills are selected](https://backstage.io/docs/tooling/cli/module-ai.md#how-skills-are-selected).
- `spec.agents`, when set, lists [`skills`](https://github.com/vercel-labs/skills) agent IDs such as `claude-code`, `codex`, or `cursor`. A skill with no `spec.agents` is installed for the target agents of the command. Each skill is copied into the skills directory of every agent that it applies to. Agents that share a skills directory, such as `codex` and `cursor`, which both use `.agents/skills`, cannot be separated, so a skill that targets one of them is available to the others as well.

### Security considerations

Skills that the CLI module selects are installed without confirmation, and ownership and system membership in the catalog are declared rather than verified. Anyone who can register an `AiResource` owned by a widely shared ancestor group, or `partOf` a system, can cause that skill to be installed for every matching user. Control who can register catalog locations, and review what would be installed with `ai resolve` or `ai skills sync --dry-run`. See the [security considerations](https://backstage.io/docs/tooling/cli/module-ai.md#security-considerations) of the AI module.

## MCP Server API Type

The `mcp-server` type is a structured subtype of the [`API` entity kind](https://backstage.io/docs/features/software-catalog/descriptor-format.md#kind-api). Use it to represent MCP servers in your catalog, capturing their transport endpoints through a `remotes` list instead of the `definition` field used by other API types like `openapi` or `graphql`.

```yaml
apiVersion: backstage.io/v1alpha1
kind: API
metadata:
  name: backstage-mcp-server
  description: An MCP server that exposes tools related to the Backstage ecosystem
  tags:
    - mcp
    - ai
spec:
  type: mcp-server
  lifecycle: experimental
  owner: team-a
  remotes:
    - type: streamable-http
      url: http://localhost:7007/api/mcp-actions/v1
```

### Fields

- `type` (required): Must be `mcp-server`.
- `lifecycle` (required): The lifecycle stage of the server, such as `experimental` or `production`.
- `owner` (required): A reference to the owning entity, typically a group or user.
- `system` (optional): A reference to the system this server belongs to.
- `remotes` (required): An array of transport endpoints, with at least one entry. Each entry has:
  - `type` (required): The transport protocol, such as `streamable-http` or `stdio`.
  - `url` (required): The endpoint URL for the MCP server.
