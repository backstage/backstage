# Backstage UI messages

Use this private package for built-in component text, including accessible names.
Keep labels supplied by the caller intact. The caller handles their translation.

## Add a message

Define a group in `src/messages.ts` with a stable component ID and plain strings.
Export each group as a separate object so bundlers can drop unused groups
when inlining this package. Import only the groups your component uses.

```ts
export const alertMessages = {
  id: 'alert',
  messages: { loading: 'Loading' },
} as const;
```

In the component, read the group once at the top level.

```tsx
import { alertMessages, useBUIMessages } from '@internal/ui-messages';

const msg = useBUIMessages(alertMessages);
return <Spinner aria-label={msg('loading')} />;
```

Add the flat key (`alert.loading` here) to `BUIMessages` in
[`@backstage/ui`](../ui/src/messages.ts). The type check in
[`messages.test.ts`](../ui/src/messages.test.ts) catches drift in either
direction. This keeps private package references out of public declarations.

## Dynamic labels

Use a complete message so translators can reorder values and choose spacing.
Use simple names inside double braces. Values are strings or numbers. Reserve
`count` for non-negative integer counts that select a cardinal plural form.

```ts
export const tablePaginationMessages = {
  id: 'tablePagination',
  messages: {
    range: '{{from}} - {{to}} of {{total}}',
    items: { one: '{{count}} item', other: '{{count}} items' },
  },
} as const;
```

```tsx
const msg = useBUIMessages(tablePaginationMessages);
msg('range', { from: 1, to: 10, total: 25 });
msg('items', { count: 25 });
```

The lookup infers required values from the English templates. A plural message
always requires a numeric `count`. Define only the English `one` and `other`
forms here. Include all six suffixes in the public key type so apps can supply
the forms their language uses. Keep keys flat and messages plain text.
Formatting directives, nesting, and markup aren't supported.

## Host integration

`BUIProvider` calls the host's optional `useTranslation` hook and shares its
lookup function across UI packages using a versioned React context. Without
a host, components use their own English strings. The host receives the
key without a plural suffix, a fully formatted English fallback, and the original values.
It selects the target language's plural form and substitutes the values.

The new frontend system exposes `buiTranslationRef` from `@backstage/plugin-app`.
It imports only the public message type for this ref. Its runtime catalog is
empty so newer UI components can supply defaults even with an older app plugin.
The app adapter treats a translation equal to its key as missing, matching
the default translation API. Custom translation APIs should return the key for
missing messages. A literal translation identical to the key also falls back
to the component default.
