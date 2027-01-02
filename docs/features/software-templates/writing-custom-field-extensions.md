---
id: writing-custom-field-extensions
title: Writing Custom Field Extensions
description: How to write your own field extensions
---

::::info
This documentation is written for the new frontend system, which is the default
in new Backstage apps. If your Backstage app still uses the old frontend system,
read the [old frontend system version of this guide](./writing-custom-field-extensions--old.md)
instead.
::::

Collecting input from the user is a very large part of the scaffolding process
and [Software Templates](../../references/glossary.md#software-templates) as a whole. Sometimes the built in components and fields
just aren't good enough, and sometimes you want to enrich the form that the
users sees with better inputs that fit better.

This is where `Custom Field Extensions` come in.

With them you can show your own `React` Components and use them to control the
state of the JSON schema, as well as provide your own validation functions to
validate the data too.

## Creating a Field Extension

Field extensions are a way to combine an ID, a `React` Component and a
`validation` function together in a modular way that you can then register as
an extension in your Backstage app.

You can create your own field extension by using the `FormFieldBlueprint` from
`@backstage/plugin-scaffolder-react/alpha` together with `createFormField`, which
types the component, validation, and optional schema.

As an example, we will create a component that validates whether a string is in the `Kebab-case` pattern.

First, create the component and validation function:

```tsx
// packages/app/src/scaffolder/ValidateKebabCase/ValidateKebabCaseExtension.tsx
import { FieldExtensionComponentProps } from '@backstage/plugin-scaffolder-react';
import type { FieldValidation } from '@rjsf/utils';
import FormControl from '@material-ui/core/FormControl';
import FormHelperText from '@material-ui/core/FormHelperText';
import Input from '@material-ui/core/Input';
import InputLabel from '@material-ui/core/InputLabel';

export const ValidateKebabCase = ({
  onChange,
  rawErrors,
  required,
  formData,
}: FieldExtensionComponentProps<string>) => {
  return (
    <FormControl
      margin="normal"
      required={required}
      error={rawErrors?.length > 0 && !formData}
    >
      <InputLabel htmlFor="validateName">Name</InputLabel>
      <Input
        id="validateName"
        aria-describedby="entityName"
        onChange={e => onChange(e.target?.value)}
      />
      <FormHelperText id="entityName">
        Use only letters, numbers, hyphens and underscores
      </FormHelperText>
    </FormControl>
  );
};

export const validateKebabCaseValidation = (
  value: string,
  validation: FieldValidation,
) => {
  const kebabCase = /^[a-z0-9-_]+$/g.test(value);

  if (kebabCase === false) {
    validation.addError(
      `Only use letters, numbers, hyphen ("-") and underscore ("_").`,
    );
  }
};
```

Then, create the extension using `FormFieldBlueprint` and `createFormField`:

```tsx
// packages/app/src/scaffolder/ValidateKebabCase/extensions.ts
import {
  FormFieldBlueprint,
  createFormField,
} from '@backstage/plugin-scaffolder-react/alpha';
import {
  ValidateKebabCase,
  validateKebabCaseValidation,
} from './ValidateKebabCaseExtension';

export const ValidateKebabCaseFieldExtension = FormFieldBlueprint.make({
  name: 'validate-kebab-case',
  params: {
    field: async () =>
      createFormField({
        name: 'ValidateKebabCase',
        component: ValidateKebabCase,
        validation: validateKebabCaseValidation,
      }),
  },
});
```

```tsx
// packages/app/src/scaffolder/ValidateKebabCase/index.ts
export { ValidateKebabCaseFieldExtension } from './extensions';
```

Once the extension is created, install it in your app by wrapping it in a frontend module and passing it to `createApp`:

```tsx title="packages/app/src/scaffolder/scaffolderModule.ts"
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { ValidateKebabCaseFieldExtension } from './ValidateKebabCase';

export const scaffolderCustomizations = createFrontendModule({
  pluginId: 'scaffolder',
  extensions: [ValidateKebabCaseFieldExtension],
});
```

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import { scaffolderCustomizations } from './scaffolder/scaffolderModule';

const app = createApp({
  features: [scaffolderCustomizations],
});

export default app.createRoot();
```

### Async Validation Function

A validation function can be asynchronous and use [Utility APIs](https://backstage.io/docs/api/utility-apis/) via the `ApiHolder` in the [field validation context](https://backstage.io/api/stable/types/_backstage_plugin-scaffolder-react.index.CustomFieldValidator.html). The example below uses the `catalogApiRef` to check if the submitted value (in this scenario an [entity](../../references/glossary.md#entity) ref) exists in the [catalog](../../references/glossary.md#software-catalog).

```tsx
import { FieldValidation } from '@rjsf/utils';
import { ApiHolder } from '@backstage/core-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';

export const customFieldExtensionValidator = async (
  value: string,
  validation: FieldValidation,
  context: { apiHolder: ApiHolder },
) => {
  const catalogApi = context.apiHolder.get(catalogApiRef);

  if ((await catalogApi?.getEntityByRef(value)) === undefined) {
    validation.addError('Entity not found');
  }
};
```

## Using the Custom Field Extension

Once registered, you can use the `ui:field` property in your templates to
reference the name of the custom field extension:

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: Test template
  title: Test template with custom extension
  description: Test template
spec:
  parameters:
    - title: Fill in some steps
      required:
        - name
      properties:
        name:
          title: Name
          type: string
          description: My custom name for the component
          ui:field: ValidateKebabCase
  steps:
  [...]
```

## Access Data from other Fields

Custom fields extensions can read data from other fields in the form via the form context. This
is something that we discourage due to the coupling that it creates, but is sometimes still
the most sensible solution.

```tsx
import {
  FormFieldBlueprint,
  createFormField,
} from '@backstage/plugin-scaffolder-react/alpha';
import { FieldExtensionComponentProps } from '@backstage/plugin-scaffolder-react';

const CustomFieldExtensionComponent = (props: FieldExtensionComponentProps<string[]>) => {
  const { formData } = props.formContext;
  ...
};

const CustomFieldExtension = FormFieldBlueprint.make({
  name: 'custom-field',
  params: {
    field: async () =>
      createFormField({
        name: 'custom-field',
        component: CustomFieldExtensionComponent,
        validation: ...,
      }),
  },
});
```

## Loading Options from an API

A common use for a custom field extension is a picker whose options come
from an API, for example a backend plugin or a third-party service reached
through the [proxy](../../plugins/proxying.md). The component below fetches
the options when it mounts, renders them in a select, and writes the chosen
value back with `onChange`, just like the static examples above.

The template passes the endpoint to call through `ui:options`, so the same
field can be reused against different endpoints. The `path` is appended to
the proxy base URL, so it should start with the proxy route you configured
in `app-config.yaml`:

```yaml
proxy:
  '/my-service': https://api.example.com/v1
```

```tsx
// packages/app/src/scaffolder/ApiPicker/ApiPickerExtension.tsx
import {
  discoveryApiRef,
  fetchApiRef,
  useApi,
} from '@backstage/frontend-plugin-api';
import { makeFieldSchema } from '@backstage/plugin-scaffolder-react';
import FormControl from '@material-ui/core/FormControl';
import FormHelperText from '@material-ui/core/FormHelperText';
import InputLabel from '@material-ui/core/InputLabel';
import MenuItem from '@material-ui/core/MenuItem';
import Select from '@material-ui/core/Select';
import useAsync from 'react-use/esm/useAsync';

type ApiPickerOption = {
  value: string;
  label: string;
};

export const ApiPickerFieldSchema = makeFieldSchema({
  output: z => z.string(),
  uiOptions: z =>
    z.object({
      path: z
        .string()
        .optional()
        .describe('Path to fetch options from, relative to the proxy'),
    }),
});

type ApiPickerProps = typeof ApiPickerFieldSchema.TProps;

export const ApiPicker = ({
  onChange,
  rawErrors,
  required,
  formData,
  uiSchema,
}: ApiPickerProps) => {
  const fetchApi = useApi(fetchApiRef);
  const discoveryApi = useApi(discoveryApiRef);
  const path = uiSchema['ui:options']?.path ?? '/my-service/options';

  const {
    value: options,
    loading,
    error,
  } = useAsync(async () => {
    const baseUrl = await discoveryApi.getBaseUrl('proxy');
    const response = await fetchApi.fetch(`${baseUrl}${path}`);
    if (!response.ok) {
      throw new Error(
        `Failed to load options: ${response.status} ${response.statusText}`,
      );
    }
    // Adapt this to the shape your API returns.
    return (await response.json()) as ApiPickerOption[];
  }, [path]);

  const helperText = error
    ? 'Could not load options, please try again later'
    : loading
    ? 'Loading options...'
    : options?.length === 0
    ? 'No options available'
    : undefined;

  return (
    <FormControl
      margin="normal"
      required={required}
      error={Boolean(error) || (rawErrors?.length > 0 && !formData)}
      disabled={loading || Boolean(error)}
    >
      <InputLabel id="api-picker-label">Option</InputLabel>
      <Select
        labelId="api-picker-label"
        id="api-picker"
        value={formData ?? ''}
        onChange={e => onChange(e.target.value as string)}
      >
        {(options ?? []).map(option => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
      {helperText && <FormHelperText>{helperText}</FormHelperText>}
    </FormControl>
  );
};
```

Using `fetchApiRef` rather than the browser `fetch` means the request
carries the user's Backstage credentials, and `discoveryApiRef` resolves
the backend base URL for your deployment instead of hard-coding a host. To
call one of your own backend plugins instead of the proxy, pass that
plugin's ID to `getBaseUrl`, for example
`discoveryApi.getBaseUrl('my-plugin')`, and set `path` to a route on that
plugin.

Register the field the same way as the earlier examples, including the
schema so it also shows up in the Custom Field Explorer:

```tsx
// packages/app/src/scaffolder/ApiPicker/extensions.ts
import {
  FormFieldBlueprint,
  createFormField,
} from '@backstage/plugin-scaffolder-react/alpha';
import { ApiPicker, ApiPickerFieldSchema } from './ApiPickerExtension';

export const ApiPickerFieldExtension = FormFieldBlueprint.make({
  name: 'api-picker',
  params: {
    field: async () =>
      createFormField({
        name: 'ApiPicker',
        component: ApiPicker,
        schema: ApiPickerFieldSchema,
      }),
  },
});
```

Add `ApiPickerFieldExtension` to the `extensions` array of the frontend
module you pass to `createApp`, as shown in
[Creating a Field Extension](#creating-a-field-extension). Templates can
then use the field and point it at an endpoint:

```yaml
spec:
  parameters:
    - title: Fill in some steps
      required:
        - option
      properties:
        option:
          title: Option
          type: string
          ui:field: ApiPicker
          ui:options:
            path: /my-service/options
```

If your app still uses the old frontend system, the component itself is
unchanged apart from importing `useApi`, `fetchApiRef`, and
`discoveryApiRef` from `@backstage/core-plugin-api`. Register it with
`createScaffolderFieldExtension` from
`@backstage/plugin-scaffolder-react` and pass it to `ScaffolderPage`
through `ScaffolderFieldExtensions`, as described in the
[old frontend system guide](./writing-custom-field-extensions--old.md).

## Previewing Custom Field Extensions

You can preview custom field extensions you write in the Backstage UI using the Custom Field Explorer
(accessible via the `/create/edit` route by default):

![Custom Field Explorer](../../assets/software-templates/custom-field-explorer.png)

In order to make your new custom field extension available in the explorer you will have to define a
JSON schema that describes the input/output types on your field like in the following example:

```tsx
// packages/app/src/scaffolder/MyCustomExtensionWithOptions/MyCustomExtensionWithOptions.tsx
import { TextField } from '@backstage/ui';
import { FieldExtensionComponentProps } from '@backstage/plugin-scaffolder-react';

export const MyCustomExtensionWithOptionsSchema = {
  uiOptions: {
    type: 'object',
    properties: {
      focused: {
        description: 'Whether to focus this field',
        type: 'boolean',
      },
    },
  },
  returnValue: { type: 'string' },
};

export const MyCustomExtensionWithOptions = ({
  onChange,
  rawErrors,
  required,
  formData,
  uiSchema,
}: FieldExtensionComponentProps<string, { focused?: boolean }>) => {
  const focused = uiSchema['ui:options']?.focused;

  return (
    <TextField
      label="My custom field"
      isRequired={required}
      isInvalid={rawErrors?.length > 0 && !formData}
      autoFocus={focused}
      value={formData ?? ''}
      onChange={onChange}
    />
  );
};
```

```tsx
// packages/app/src/scaffolder/MyCustomExtensionWithOptions/extensions.ts
import {
  FormFieldBlueprint,
  createFormField,
} from '@backstage/plugin-scaffolder-react/alpha';
import {
  MyCustomExtensionWithOptions,
  MyCustomExtensionWithOptionsSchema,
} from './MyCustomExtensionWithOptions';

export const MyCustomFieldWithOptionsExtension = FormFieldBlueprint.make({
  name: 'MyCustomExtensionWithOptions',
  params: {
    field: async () =>
      createFormField({
        name: 'MyCustomExtensionWithOptions',
        component: MyCustomExtensionWithOptions,
        schema: MyCustomExtensionWithOptionsSchema,
      }),
  },
});
```

We recommend using a library like [zod](https://github.com/colinhacks/zod) to define your schema
and the provided `makeFieldSchemaFromZod` helper utility function to generate both the JSON schema
and type for your field props to prevent having to duplicate the definitions:

```tsx
// packages/app/src/scaffolder/MyCustomExtensionWithOptions/MyCustomExtensionWithOptions.tsx
import { TextField } from '@backstage/ui';
import { z } from 'zod/v3';
import { makeFieldSchemaFromZod } from '@backstage/plugin-scaffolder';

const MyCustomExtensionWithOptionsFieldSchema = makeFieldSchemaFromZod(
  z.string(),
  z.object({
    focused: z.boolean().optional().describe('Whether to focus this field'),
  }),
);

export const MyCustomExtensionWithOptionsSchema =
  MyCustomExtensionWithOptionsFieldSchema.schema;

type MyCustomExtensionWithOptionsProps =
  typeof MyCustomExtensionWithOptionsFieldSchema.type;

export const MyCustomExtensionWithOptions = ({
  onChange,
  rawErrors,
  required,
  formData,
  uiSchema,
}: MyCustomExtensionWithOptionsProps) => {
  const focused = uiSchema['ui:options']?.focused;

  return (
    <TextField
      label="My custom field"
      isRequired={required}
      isInvalid={rawErrors?.length > 0 && !formData}
      autoFocus={focused}
      value={formData ?? ''}
      onChange={onChange}
    />
  );
};
```
