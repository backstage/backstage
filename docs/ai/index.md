---
id: overview
title: Overview
description: An overview of the AI features in Backstage.
---

Backstage includes support for AI coding assistants at several levels: the Software Catalog can model AI-related resources, the MCP Actions Backend exposes Backstage functionality as Model Context Protocol (MCP) tools, and published skills teach AI assistants how to perform common Backstage tasks.

## AI in the Software Catalog

You can represent AI-related resources as [entities in the Software Catalog](./ai-in-the-catalog.md). The [`AiResource`](./ai-in-the-catalog.md#airesource-entity-kind) entity kind models skills and governance rules as first-class entities with ownership, lifecycle, and dependency tracking. MCP servers can be represented using the [`API` kind with `type: mcp-server`](./ai-in-the-catalog.md#mcp-server-api-type), which captures transport endpoints through a `remotes` list.

## MCP Actions

The [MCP Actions Backend](./mcp-actions.md) plugin exposes actions registered with the [Actions Registry](../backend-system/core-services/actions-registry.md) as tools that MCP clients can call. AI coding assistants like Claude, Cursor, and VS Code Copilot can then query your Software Catalog, execute Software Templates, and search across your portal.

The MCP server uses the Streamable HTTP transport and supports OAuth authentication through [Client ID Metadata Documents (CIMD)](./mcp-actions.md#client-id-metadata-documents). See the [well-known actions](./well-known-actions.md) page for a reference of the actions that ship with Backstage.

## Published skills

[Published skills](./skills.md) are self-contained guidance files that teach AI coding assistants how to perform common Backstage engineering tasks. Skills are published to a [well-known endpoint](https://backstage.io/.well-known/skills/) on `backstage.io` and can be installed into any repository with the [`skills.sh`](https://skills.sh/) tool.

Skills cover tasks such as migrating apps and plugins to the new frontend system, instrumenting analytics events, and migrating from Material UI (MUI) to Backstage UI (BUI). See the [well-known skills](./well-known-skills.md) page for the full list.

## Using the documentation with AI tools

AI coding assistants can read the Backstage documentation through entry points on the documentation site, or search it through a hosted MCP server.

### Agent discovery

The documentation site has entry points for agents. [`/llms.txt`](https://backstage.io/llms.txt) indexes every documentation page. [`/llms-full.txt`](https://backstage.io/llms-full.txt) holds the full documentation in one document. Appending `.md` to any documentation page URL returns that page as markdown. Every HTML page carries a visually hidden directive near the top of the body pointing agents at `/llms.txt`, so agents can start at `/llms.txt` and read the documentation without parsing the site's navigation markup.

### Documentation MCP server

A hosted MCP server at `https://backstage.mcp.kapa.ai` lets your AI coding assistant search the Backstage documentation, so its answers come from the current docs rather than its training data.

For Claude Code, add the server to `.mcp.json` in your project root, or to `~/.claude.json` to use it only for yourself. The `"type": "http"` field is required. Without it, Claude Code treats the entry as a local stdio server and skips it. After adding the server, run `/mcp` to sign in. See the [Claude Code MCP documentation](https://code.claude.com/docs/en/mcp) for details.

```json title=".mcp.json"
{
  "mcpServers": {
    "backstage-kapa": {
      "type": "http",
      "url": "https://backstage.mcp.kapa.ai"
    }
  }
}
```

For Cursor, add the server to `~/.cursor/mcp.json` to use it in all projects, or to `.cursor/mcp.json` for a single project. Cursor doesn't need a `type` field for remote servers. Cursor Cloud Agents don't read `~/.cursor/mcp.json`, so add the server for those at [cursor.com/agents](https://cursor.com/agents). See the [Cursor MCP documentation](https://cursor.com/docs/mcp) for details.

```json title=".cursor/mcp.json"
{
  "mcpServers": {
    "backstage-kapa": {
      "url": "https://backstage.mcp.kapa.ai"
    }
  }
}
```

For GitHub Copilot, add the server to `.mcp.json` at your workspace root, or to `~/.copilot/mcp-config.json` (`$COPILOT_HOME/mcp-config.json` if that variable is set) to use it only for yourself.

```json title=".mcp.json"
{
  "mcpServers": {
    "backstage-kapa": {
      "type": "http",
      "url": "https://backstage.mcp.kapa.ai",
      "tools": ["*"]
    }
  }
}
```
