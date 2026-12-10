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
