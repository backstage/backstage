> For the complete documentation index, see [llms.txt](/llms.txt)

# Explore the portal

> Explore the features and example data in a generated Backstage app

Audience: Developers and administrators

In this step, you will explore the default base app without changing its
configuration. Keep the app running with `yarn start` while you follow the
steps.

## Explore the Software Catalog

1. Open [http://localhost:3000](http://localhost:3000). The generated app opens
   the [Software Catalog](https://backstage.io/docs/features/software-catalog.md) as its home
   page.

1. Find these [entity kinds](https://backstage.io/docs/features/software-catalog/system-model.md) in
   the catalog:

   - **example-website**, a Component.
   - **examples**, a System.
   - **example-grpc-api**, an API.

1. Open **example-website** and inspect its relationships. The component belongs
   to the **examples** system and provides **example-grpc-api**.

These entities are loaded from `examples/entities.yaml`. They demonstrate the
[catalog descriptor format](https://backstage.io/docs/features/software-catalog/descriptor-format.md)
for ownership, lifecycle, APIs, and relationships.

## Search the catalog

1. Open **Search** in the sidebar.
1. Search for `example-website`.
1. Open the matching catalog result.

The generated backend includes the [Search plugin](https://backstage.io/docs/features/search/getting-started.md)
and a [catalog search collator](https://backstage.io/docs/features/search/collators.md), so the
example entities are searchable without additional configuration.

## Inspect the software template

1. Open **Create** in the sidebar.
1. Find **Example Node.js Template**.
1. Open the template and review its input fields, but do not run it.

The [software template](https://backstage.io/docs/features/software-templates.md) is loaded
from `examples/template/template.yaml`. Running it publishes a repository to
GitHub, which requires a configured
[GitHub integration](https://backstage.io/docs/integrations/github/locations.md). You will configure
integrations when adapting Backstage for your organization, not during this
tutorial on the default base app.

## Check your local identity and preferences

Open **Settings** in the sidebar. The profile identifies you as the guest user
because the generated app uses the
[guest authentication provider](https://backstage.io/docs/auth/guest/provider.md) for local
development. You can also switch between the built-in light and dark themes.

Production deployments must replace guest authentication with an appropriate
[identity provider](https://backstage.io/docs/auth.md). The
[Deployment Golden Path](https://backstage.io/docs/golden-path/deployment.md) covers that requirement.

## Verify your understanding

Before continuing, confirm that you can:

- Find the example component, system, and API in the catalog.
- Follow the relationships between those entities.
- Find a catalog entity through Search.
- Locate the example software template.
- Identify the current guest user in Settings.

## Next step

Continue to [understand the generated project](https://backstage.io/docs/next/golden-path/create-app/understand-project.md).
