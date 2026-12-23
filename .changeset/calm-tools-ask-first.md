---
'@backstage/plugin-mcp-actions-backend': patch
---

Added opt-in approval of MCP tool calls. Set `mcpActions.approvals` to choose the tool calls that a signed-in user must approve with a passkey before they run. Each approval is valid for one run of the exact call that the user saw. This requires the `@backstage/plugin-mcp-actions` frontend plugin. See the [documentation](https://backstage.io/docs/ai/mcp-actions#tool-call-approval) for details.
