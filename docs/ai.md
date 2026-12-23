> For the complete documentation index, see [llms.txt](/llms.txt)

# Overview

> An overview of the AI features in Backstage.

Backstage includes support for AI coding assistants at several levels: the Software Catalog can model AI-related resources, the MCP Actions Backend exposes Backstage functionality as Model Context Protocol (MCP) tools, and published skills teach AI assistants how to perform common Backstage tasks.

## AI in the Software Catalog

You can represent AI-related resources as [entities in the Software Catalog](https://backstage.io/docs/ai/ai-in-the-catalog.md). The [`AiResource`](https://backstage.io/docs/ai/ai-in-the-catalog.md#airesource-entity-kind) entity kind models skills and governance rules as first-class entities with ownership, lifecycle, and dependency tracking. MCP servers can be represented using the [`API` kind with `type: mcp-server`](https://backstage.io/docs/ai/ai-in-the-catalog.md#mcp-server-api-type), which captures transport endpoints through a `remotes` list.

## MCP Actions

The [MCP Actions Backend](https://backstage.io/docs/ai/mcp-actions.md) plugin exposes actions registered with the [Actions Registry](https://backstage.io/docs/backend-system/core-services/actions-registry.md) as tools that MCP clients can call. AI coding assistants like Claude, Cursor, and VS Code Copilot can then query your Software Catalog, execute Software Templates, and search across your portal.

The MCP server uses the Streamable HTTP transport and supports OAuth authentication through [Client ID Metadata Documents (CIMD)](https://backstage.io/docs/ai/mcp-actions.md#client-id-metadata-documents). See the [well-known actions](https://backstage.io/docs/ai/well-known-actions.md) page for a reference of the actions that ship with Backstage.

## Published skills

[Published skills](https://backstage.io/docs/ai/skills.md) are self-contained guidance files that teach AI coding assistants how to perform common Backstage engineering tasks. Skills are published to a [well-known endpoint](https://backstage.io/.well-known/skills/) on `backstage.io` and can be installed into any repository with the [`skills.sh`](https://skills.sh/) tool.

Skills cover tasks such as migrating apps and plugins to the new frontend system, instrumenting analytics events, and migrating from Material UI (MUI) to Backstage UI (BUI). See the [well-known skills](https://backstage.io/docs/ai/well-known-skills.md) page for the full list.

## Using the documentation with AI tools

AI coding assistants can read the Backstage documentation through entry points on the documentation site, or search it through a hosted MCP server.

### Agent discovery

The documentation site has entry points for agents. [`/llms.txt`](https://backstage.io/llms.txt) indexes every documentation page. [`/llms-full.txt`](https://backstage.io/llms-full.txt) holds the full documentation in one document. Appending `.md` to any documentation page URL returns that page as markdown. Every HTML page carries a visually hidden directive near the top of the body pointing agents at `/llms.txt`, so agents can start at `/llms.txt` and read the documentation without parsing the site's navigation markup.

### Documentation MCP server

A hosted MCP server at `https://backstage.mcp.kapa.ai` lets your AI coding assistant search the Backstage documentation, so its answers come from the current docs rather than its training data. Add it to your MCP client's configuration:

```json
{
  "mcpServers": {
    "backstage-kapa": {
      "type": "http",
      "url": "https://backstage.mcp.kapa.ai"
    }
  }
}
```

See your client's documentation for where its MCP configuration file lives.
