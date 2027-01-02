---
id: internationalization
title: Internationalization
sidebar_label: Internationalization
description: Adding internationalization to plugins and apps
---

## Overview

The Backstage core function provides internationalization for plugins and apps. The underlying library is [`i18next`](https://www.i18next.com/) with some additional Backstage typescript magic for type safety with keys.

## For a plugin developer

When you are creating your plugin, you have the possibility to use `createTranslationRef` to define all messages for your plugin. For example:

```ts
import { createTranslationRef } from '@backstage/frontend-plugin-api';

/** @alpha */
export const myPluginTranslationRef = createTranslationRef({
  id: 'plugin.my-plugin',
  messages: {
    indexPage: {
      title: 'All your components',
      createButtonTitle: 'Create new component',
    },
    entityPage: {
      notFound: 'Entity not found',
    },
  },
});
```

And then use these messages in your components like:

```tsx
import { useTranslationRef } from '@backstage/frontend-plugin-api';

const { t } = useTranslationRef(myPluginTranslationRef);

return (
  <PageHeader title={t('indexPage.title')}>
    <Button onClick={handleCreateComponent}>
      {t('indexPage.createButtonTitle')}
    </Button>
  </PageHeader>
);
```

You will see how the initial dictionary structure and nesting get converted into dot notation, so we encourage `camelCase` in key names and lean on the nesting structure to separate keys.

### Guidelines for `i18n` messages and keys

The API for `i18n` messages and keys can be pretty tricky to get right, as it's a pretty flexible API. We've put together some guidelines to help you get started that encourage good practices when thinking about translating plugins:

#### Key names

When defining messages it is recommended to use a nested structure that represents the semantic hierarchy in your translations. This allows for better organization and understanding of the structure. For example:

```ts
export const myPluginTranslationRef = createTranslationRef({
  id: 'plugin.my-plugin',
  messages: {
    dashboardPage: {
      title: 'All your components',
      subtitle: 'Create new component',
      widgets: {
        weather: {
          title: 'Weather',
          description: 'Shows the weather',
        },
        calendar: {
          title: 'Calendar',
          description: 'Shows the calendar',
        },
      },
    },
    entityPage: {
      notFound: 'Entity not found',
    },
  },
});
```

Think about the semantic placement of content rather than the text content itself. Group related translations under a common prefix, and use nesting to represent relationships between different parts of your application. It's good to start grouping under extensions, page sections, or visual scopes and experiences.

Translations should avoid using their own text content as key where possible, as this can lead to confusion if the translation changes. Instead prefer to use keys that describe the location or usage of the text.

#### Common Key names

This list is intended to grow over time, but below are some examples of common key names and patterns that we encourage you to use where possible:

- `${page}.title`
- `${page}.subtitle`
- `${page}.description`

- `${page}.header.title`

#### Key reuse

Reusing the same key in multiple places is discouraged. This helps prevent ambiguity, and instead keeps the usage of each key as clear as possible. Consider creating duplicate keys that are grouped under a semantic section instead.

#### Flat keys

Avoid a flat key structure at the root level, as it can lead to naming conflicts and make the translation file harder to manage and change evolve over time. Instead, group translations under a common prefix.

```ts
export const myPluginTranslationRef = createTranslationRef({
  id: 'plugin.my-plugin',
  messages: {
    // this is BAD
    title: 'My page',
    subtitle: 'My subtitle',
    // this is GOOD
    dashboardPage: {
      header: {
        title: 'All your components',
        subtitle: 'Create new component',
      },
    },
  },
});
```

#### Plurals

The `i18next` library, which is used as the underlying implementation, has built-in support for pluralization. You can use this feature as is described in [the documentation](https://www.i18next.com/translation-function/plurals).

We encourage you to use this feature and avoid creating different key prefixes for pluralized content. For example:

```ts
export const myPluginTranslationRef = createTranslationRef({
  id: 'plugin.my-plugin',
  messages: {
    dashboardPage: {
      title: 'All your components',
      subtitle: 'Create new component',
      cards: {
        title_one: 'You have one card',
        title_two: 'You have two cards',
        title_other: 'You have many cards ({{count}})',
      },
    },
    entityPage: {
      notFound: 'Entity not found',
    },
  },
});
```

#### JSX Elements

The translation API supports interpolation of JSX elements by passing them directly as values to the translation function. If any of the provided interpolation values are JSX elements, the translation function will return a JSX element instead of a string.

For example, you might define the following messages:

```ts title="define the message"
export const myPluginTranslationRef = createTranslationRef({
  id: 'plugin.my-plugin',
  messages: {
    entityPage: {
      redirect: {
        message: 'The entity you are looking for has been moved to {{link}}.',
        link: 'new location',
      },
    },
  },
});
```

Which can be used within a component like this:

```tsx title="use within a component"
const { t } = useTranslationRef(myPluginTranslationRef);

return (
  <div>
    {t('entityPage.redirect.message', {
      link: <a href="/new-location">{t('entityPage.redirect.link')}</a>,
    })}
  </div>
);
```

The return type of the outer `t` function will be a `JSX.Element`, with the underlying value being a React fragment of the different parts of the message.

## For an application developer

As an app developer you can both override the default English messages of any plugin, and provide translations for additional languages.

### Overriding messages

To customize specific messages without adding new languages, create a translation extension using `TranslationBlueprint` from `@backstage/plugin-app-react` together with `createTranslationMessages` from `@backstage/frontend-plugin-api`:

```ts
import { createTranslationMessages } from '@backstage/frontend-plugin-api';
import { TranslationBlueprint } from '@backstage/plugin-app-react';
import { catalogTranslationRef } from '@backstage/plugin-catalog/alpha';

const catalogTranslations = TranslationBlueprint.make({
  name: 'catalog-overrides',
  params: {
    resource: createTranslationMessages({
      ref: catalogTranslationRef,
      messages: {
        'indexPage.title': 'Service directory',
        'indexPage.createButtonTitle': 'Register new service',
      },
    }),
  },
});
```

Register the extension in an app module, then add the module to your app's existing features:

```ts
import { createApp } from '@backstage/frontend-defaults';
import { createFrontendModule } from '@backstage/frontend-plugin-api';

const appModuleTranslations = createFrontendModule({
  pluginId: 'app',
  extensions: [catalogTranslations],
});

const app = createApp({
  features: [
    // ...your existing features
    appModuleTranslations,
  ],
});
```

The examples in this guide define modules inline for simplicity. You can also place a frontend module in a separate package in your workspace.

You only need to include the keys you want to override — any missing keys fall back to the plugin's defaults.

### Adding language translations

To add support for additional languages, create a translation resource with lazy-loaded message files for each language, and install it using `TranslationBlueprint`:

```ts
import { createTranslationResource } from '@backstage/frontend-plugin-api';
import { TranslationBlueprint } from '@backstage/plugin-app-react';
import { userSettingsTranslationRef } from '@backstage/plugin-user-settings/alpha';

const userSettingsTranslations = TranslationBlueprint.make({
  name: 'user-settings-zh',
  params: {
    resource: createTranslationResource({
      ref: userSettingsTranslationRef,
      translations: {
        zh: () => import('./userSettings-zh'),
      },
    }),
  },
});
```

The translation messages can be defined using `createTranslationMessages` for type safety:

```ts
// packages/app/src/translations/userSettings-zh.ts

import { createTranslationMessages } from '@backstage/frontend-plugin-api';
import { userSettingsTranslationRef } from '@backstage/plugin-user-settings/alpha';

const zh = createTranslationMessages({
  ref: userSettingsTranslationRef,
  full: false, // False means that this is a partial translation
  messages: {
    'languageToggle.title': '语言',
    'languageToggle.select': '选择{{language}}',
  },
});

export default zh;
```

Or as a plain object export:

```ts
// packages/app/src/translations/userSettings-zh.ts
export default {
  'languageToggle.title': '语言',
  'languageToggle.select': '选择{{language}}',
  'languageToggle.description': '切换语言',
  'themeToggle.title': '主题',
  'themeToggle.description': '切换主题',
  'themeToggle.select': '选择{{theme}}',
  'themeToggle.selectAuto': '选择自动主题',
  'themeToggle.names.auto': '自动',
  'themeToggle.names.dark': '暗黑',
  'themeToggle.names.light': '明亮',
};
```

Register the translation extension in an app module. If you already have an app module for translations, add it to that module's `extensions` array instead:

```ts
import { createApp } from '@backstage/frontend-defaults';
import { createFrontendModule } from '@backstage/frontend-plugin-api';

const appModuleTranslations = createFrontendModule({
  pluginId: 'app',
  extensions: [userSettingsTranslations],
});

const app = createApp({
  features: [
    // ...your existing features
    appModuleTranslations,
  ],
});
```

### Declaring available languages

Installing translation extensions makes the translated messages available, but the language switcher in the Settings page only appears once you declare two or more supported languages. Configure this in your `app-config.yaml` using the `api:app/app-language` extension:

```yaml
app:
  extensions:
    - api:app/app-language:
        config:
          availableLanguages:
            - en
            - zh
          defaultLanguage: en
```

The `availableLanguages` array controls which languages appear as options in the Settings page. The `defaultLanguage` sets the language used before the user makes a selection, and defaults to `en` if not specified. If you configure `availableLanguages`, the `defaultLanguage` must be one of those entries — if you omit `defaultLanguage`, make sure `en` is included in `availableLanguages`, otherwise the app can fail to start.

Go to the Settings page — you should see a language select dropdown. Switch languages to verify your translations are loaded correctly.

### Testing translations with pseudo-localization

_Pseudo-localization_ shows the app in generated test variants of your languages, so you can find text that can't be translated yet without waiting for real translations. When you enable it, a variant of each language is added to the language select dropdown in the Settings page, such as `en-XA` for English and `de-XA` for German. In these variants, every translatable message is generated from the text of the original language:

- Letters are replaced with similar accented lookalikes, so `Create Component` becomes `[Çŕéåţé Çöɱþöñéñţ ~~~~~~]`.
- The text is about a third longer, to show how the layout handles languages with longer words.
- Each message is wrapped in square brackets, to show where a message is cut off or built from several messages.
- A message without a translation in the original language uses the English text and is wrapped in `⟦…⟧` instead, so `de-XA` shows `⟦Çŕéåţé Çöɱþöñéñţ ~~~~~~⟧` if `Create Component` isn't translated to German.

Placeholders, such as entity names or numbers, are inserted unchanged. Languages that don't use Latin letters, such as Chinese, keep their characters but still get the extra length and brackets.

When you browse the app in a pseudo-localization variant, look for these signs:

- Plain text without brackets comes from a hardcoded string or a library that doesn't use Backstage translations.
- Text in `⟦…⟧` is missing a translation for the selected language.
- A message without its closing bracket is cut off by the layout.
- Several bracketed fragments that form one sentence are built from separate messages and are hard to translate correctly.

To enable pseudo-localization, set `pseudoLocalization` in the configuration of the `api:app/app-language` extension:

```yaml title="app-config.local.yaml"
app:
  extensions:
    - api:app/app-language:
        config:
          availableLanguages:
            - en
            - de
          pseudoLocalization: true
```

When `pseudoLocalization` is `true`, a variant is added for each available language, so this example adds `en-XA` and `de-XA`. To add variants for only some languages, set `pseudoLocalization` to a list of them instead, such as `[de]`. Languages that include a region or script, such as `pt-BR` or `zh-Hant`, can't have a variant.

Pseudo-localization is meant for development and testing. Enable it only in local configuration, such as `app-config.local.yaml`, so that users don't see the test languages in production.

### Translating page titles

Page and sub-page blueprints accept either a plain title string or a message
reference. To enable a translated title, select a message from your plugin's
existing translation ref:

```tsx
PageBlueprint.make({
  params: {
    path: '/my-plugin',
    title: myPluginTranslationRef('indexPage.title'),
    loader: () => import('./MyPage').then(m => <m.MyPage />),
  },
});
```

`SubPageBlueprint` accepts the same title form for its tab and breadcrumb label.
`EntityContentBlueprint` from `@backstage/plugin-catalog-react/alpha` also accepts
message references for entity content titles:

```tsx
EntityContentBlueprint.make({
  name: 'overview',
  params: {
    path: '/overview',
    title: myPluginTranslationRef('entityPage.overview'),
    loader: () => import('./EntityOverview').then(m => <m.EntityOverview />),
  },
});
```

Both catalog entity page layouts update tab labels, grouped tab ordering, and the
active content's document title when the language changes, preserving mounted
content and form state.

Install translations using the existing `TranslationBlueprint` and translation
resources described above. No additional title bundles or APIs are required.
Existing string title parameters keep their behavior.

Translated title groups wait until their selected-language resources are ready
before first rendering, showing the app's loading indicator in the meantime.
When English (`en`) is selected, a `title` configured on a page, sub-page, or
entity content extension overrides its English message. Other languages use the
translation API's usual fallbacks. For example, a missing Swedish translation
falls back to the English message even if you configured a title.
During later language changes, each group updates together once all of its
translation resources are ready. Until then, the previous resolved titles remain
visible without remounting page content. Hidden entity tabs and pages excluded
from navigation do not delay the corresponding visible titles.

If a title resource fails to load, previously resolved titles remain visible.
A group without resolved titles uses the translation API's available fallback
messages instead. Failures are reported without replacing the page or navigation
with an error screen. Selecting another language resumes normal loading.

When an entity refresh changes the available tabs, existing visible tabs keep
their resolved titles and form state. Newly visible translated tabs wait until
the replacement title group is ready. Opening a pending tab directly shows the
loading indicator until that group is ready.

TypeScript checks the selected key and rejects title messages that require
replacement values or a plural count. Nested messages are supported when none
of the referenced messages require values.

### Resolving translation tuples

Use `useTranslationRefTuples` to resolve a group of messages, such as titles
from `coreExtensionData.titleTranslation`. The hook accepts only messages
that need no formatting values.

It returns `undefined` during initial loading and preserves the positions of
missing tuples so you can use static labels for those items. During language
changes, the previous labels stay visible until the group is ready.

```tsx
const labels = useTranslationRefTuples(
  items.map(item => item.titleTranslation),
);
if (!labels) {
  return <Progress />;
}

return items.map((item, index) => (
  <li key={item.id}>{labels[index] ?? item.title}</li>
));
```

To override a message for one use, set `defaultLanguageOverride` on the tuple.
The override applies only when English (`en`) is selected. Other languages
still fall back to the original message.

```ts
const label = {
  ...myPluginTranslationRef('indexPage.title'),
  defaultLanguageOverride: 'My services',
};
```

### Using the CLI for full translation workflows

When translating your app to other languages at scale — especially when working with external translation systems — the Backstage CLI provides `translations export` and `translations import` commands that automate the extraction and wiring of translation messages across all your plugin dependencies.

#### Exporting default messages

From your app package directory (e.g. `packages/app`), run:

```bash
yarn backstage-cli translations export
```

This scans all frontend plugin dependencies (including transitive ones) for `TranslationRef` definitions and writes their default English messages as JSON files:

```text
translations/
  manifest.json
  messages/
    catalog.en.json
    org.en.json
    scaffolder.en.json
    ...
```

Each `.en.json` file contains the flattened message keys and their default values:

```json
{
  "indexPage.title": "All your components",
  "indexPage.createButtonTitle": "Create new component",
  "entityPage.notFound": "Entity not found"
}
```

#### Creating translations

Copy the exported files and translate them for your target languages:

```bash
cp translations/messages/catalog.en.json translations/messages/catalog.zh.json
```

Then edit `catalog.zh.json` with the translated strings. You only need to include the keys you want to translate — missing keys fall back to the English defaults at runtime.

#### Generating wiring code

Once you have translated files in place, run:

```bash
yarn backstage-cli translations import
```

This generates a TypeScript module at `src/translations/resources.ts` that exports an array of translation resources with lazy-loaded message files:

```ts
// This file is auto-generated by backstage-cli translations import
// Do not edit manually.

import { createTranslationResource } from '@backstage/frontend-plugin-api';
import { catalogTranslationRef } from '@backstage/plugin-catalog/alpha';

export default [
  createTranslationResource({
    ref: catalogTranslationRef,
    translations: {
      zh: () => import('../../translations/messages/catalog.zh.json'),
    },
  }),
];
```

Create a `TranslationBlueprint` extension for each resource and register the extensions in a module for the `app` plugin. Use each resource's `id` as its extension name so the names are unique within the module:

```ts
import { createApp } from '@backstage/frontend-defaults';
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { TranslationBlueprint } from '@backstage/plugin-app-react';
import translationResources from './translations/resources';

const appModuleTranslations = createFrontendModule({
  pluginId: 'app',
  extensions: translationResources.map(resource =>
    TranslationBlueprint.make({
      name: resource.id,
      params: { resource },
    }),
  ),
});

const app = createApp({
  features: [
    // ...your existing features
    appModuleTranslations,
  ],
});
```

Keep this registration outside the generated file so it is preserved when you rerun `translations import`.

To make the imported languages selectable, also [declare the available languages](#declaring-available-languages).

#### Custom file patterns

By default, message files use the pattern `messages/{id}.{lang}.json` (e.g. `messages/catalog.en.json`). You can change this with the `--pattern` option:

```bash
yarn backstage-cli translations export --pattern '{lang}/{id}.json'
```

This produces a directory structure grouped by language instead:

```text
translations/en/catalog.json
translations/zh/catalog.json
```

The pattern is stored in the manifest, so the `import` command automatically uses the same layout.

#### Integration with external translation systems

The exported JSON files are standard key-value pairs compatible with most external translation systems. A typical workflow looks like:

1. Run `translations export` to generate the source English files
2. Upload the `.en.json` files to your translation system
3. Download the translated files back into the translations directory
4. Run `translations import` to regenerate the wiring code

For full command reference, see the [CLI commands documentation](../../tooling/cli/module-translations.md#translations-export).
