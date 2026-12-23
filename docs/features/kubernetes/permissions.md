> For the complete documentation index, see [llms.txt](/llms.txt)

# Permissions

> Configuring permissions for Kubernetes plugin

The [Kubernetes plugin](https://backstage.io/docs/references/glossary.md#kubernetes-backstage-plugin) integrates with the permission framework.
[Administrators](https://backstage.io/docs/references/glossary.md#administrator) can define PermissionPolicies
to restrict access to the `/clusters`, `/services/:serviceId`, `/resources` and `/proxy` endpoints.

This feature assumes your Backstage instance has enabled the [permissions framework](https://backstage.io/docs/permissions/getting-started).

### Available permissions

| Name                      | Policy | Description                                                                                                                               |
| ------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| kubernetes.clusters.read  | read   | Allows the user to read Kubernetes clusters information under `/clusters`                                                                 |
| kubernetes.resources.read | read   | Allows the user to read Kubernetes resources information under `/services/:serviceId` and `/resources`                                    |
| kubernetes.proxy          |        | Allows the user to make arbitrary requests to the [REST API](https://kubernetes.io/docs/reference/using-api/api-concepts/) under `/proxy` |
