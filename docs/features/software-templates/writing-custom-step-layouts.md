> For the complete documentation index, see [llms.txt](/llms.txt)

# Writing custom step layouts

> How to override the default step form layout

::::info
This documentation is written for the new frontend system, which is the default
in new Backstage apps. If your Backstage app still uses the old frontend system,
read the [old frontend system version of this guide](https://backstage.io/docs/features/software-templates/writing-custom-step-layouts--old.md)
instead.
::::

:::caution
Custom step layouts are not yet supported in the new frontend system. The
[scaffolder](https://backstage.io/docs/references/glossary.md#scaffolder) plugin does not provide an extension blueprint or input for
registering custom layouts in the new system.

If you need custom step layouts, you can continue using the
[old frontend system](https://backstage.io/docs/features/software-templates/writing-custom-step-layouts--old.md) approach with
`createScaffolderLayout` and the `ScaffolderLayouts` component.
:::
