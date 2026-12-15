# @backstage/cli-module-ai

Experimental CLI module that is the home of the Backstage CLI's AI skills
commands. It adds `backstage-cli ai resolve`, which shows which skills from
your Backstage catalog apply to the repository you are working in, and why, and
`backstage-cli ai skills sync`, which installs them into your coding agents, and
`backstage-cli ai skills status`, which shows which of them are installed, and
`backstage-cli ai hooks install`, which keeps them in sync at the start of every
agent session. See
the [AI Module documentation](https://backstage.io/docs/tooling/cli/module-ai)
for the commands and their options.

This module is not part of `@backstage/cli-defaults`. Install the module as a
development dependency:

```shell
yarn add --dev @backstage/cli-defaults @backstage/cli-module-ai
```

## Documentation

- [Backstage Readme](https://github.com/backstage/backstage/blob/master/README.md)
- [Backstage Documentation](https://backstage.io/docs)
- [AI Module](https://backstage.io/docs/tooling/cli/module-ai)
