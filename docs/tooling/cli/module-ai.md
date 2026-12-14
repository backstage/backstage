---
id: module-ai
title: AI Module
description: Experimental CLI module that installs the AI skills from your Backstage catalog that apply to your repository.
---

The AI module (`@backstage/cli-module-ai`) is an experimental CLI module. It
resolves which `AiResource` skills apply to the repository you are working in
and installs them into your coding agents using [`skills.sh`](https://skills.sh/).
The module does not register any commands.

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

- A signed-in session on your Backstage instance, created with
  [`auth login`](./module-auth.md#auth-login).
- A catalog backend with the AI model module installed, supporting `$contains`
  predicate queries on entity relations.
