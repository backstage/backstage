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
