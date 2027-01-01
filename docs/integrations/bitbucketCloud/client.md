---
id: client
title: Bitbucket Cloud Client
sidebar_label: Client
description: The shared Bitbucket Cloud API client and how to maintain its generated models
---

The `@backstage/plugin-bitbucket-cloud-common` package provides a reusable API
client for the Bitbucket Cloud API. It is used by the Bitbucket Cloud catalog
modules, scaffolder modules, and other plugins that talk to Bitbucket Cloud.

Using a shared client makes it possible to control all traffic going from
Backstage to the Bitbucket Cloud API, as opposed to using separate clients or
inline API calls. This can later be used to add features such as rate limiting.

This page is aimed at contributors who maintain the client. If you only want to
connect Backstage to Bitbucket Cloud, see
[Locations](locations.md) and [Discovery](discovery.md).

## Maintaining the generated code

The models used by the client are generated from a local copy of the Bitbucket
Cloud OpenAPI Specification, `bitbucket-cloud.oas.json`. The client itself is
not generated. All commands below are run from the
`plugins/bitbucket-cloud-common` directory.

### Refresh the schema

This command downloads the latest version of the Bitbucket Cloud OpenAPI
Specification and applies some mutations that fix bugs or improve the schema
for better code generation output.

```sh
yarn refresh-schema
```

### Generate the models

This command generates the models from the local OpenAPI Specification file
and applies some post-cleanup to improve the generated output.

```sh
yarn generate-models
```

### Reduce the models

To keep the API surface minimal, this command only keeps the generated models
that are used by the client implementation, either directly or transitively.
It considers all members of the `Models` module.

```sh
yarn reduce-models
```

### Update the models

Updating the models is a combination of the three steps above: refresh the
schema, re-generate the models, and reduce the models to the minimum needed.

## Adding a new client method

To add a new method to the client that uses a new endpoint or new models:

1. Optionally [refresh the schema](#refresh-the-schema) to get the latest
   version.
2. [Generate the models](#generate-the-models). At this point all models are
   available for use in your new method.
3. Implement the new method in the client.
4. [Reduce the models](#reduce-the-models) to the minimum needed.
