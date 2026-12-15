> For the complete documentation index, see [llms.txt](/llms.txt)

# AI Module

> Experimental CLI module that is the home of the Backstage CLI's AI skills commands. It does not register any commands in this release.

The AI module (`@backstage/cli-module-ai`) is an experimental CLI module. It is
the home of the Backstage CLI's AI skills commands, which resolve which
`AiResource` skills apply to the repository you are working in and install them
into your coding agents using [`skills.sh`](https://skills.sh/).

:::caution[Experimental]
This module registers no commands in this release.
:::

## Installation

This module is not part of `@backstage/cli-defaults`. Add it to your root
`package.json` and the CLI discovers it automatically. Installing any CLI module
in the root disables the CLI's built-in fallback to the default modules, so make
sure `@backstage/cli-defaults`, or the individual modules you rely on, are also
declared in your root `package.json`:

```bash title="From your root directory"
yarn add --dev @backstage/cli-defaults @backstage/cli-module-ai
```
