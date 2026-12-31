# Backstage UI messages

Use this private package for built-in component text, including accessible names.
Keep labels supplied by the caller intact. The caller handles their translation.

## Add a message

Define a group in `src/messages.ts` with a stable component ID and plain strings.
Keep the pure annotation so bundlers can drop unused groups when inlining this
package into each UI library. Import only the groups your component uses.

```ts
export const alertMessages = /* @__PURE__ */ createMessages('alert', {
  loading: 'Loading',
});
```

In the component, read the group once at the top level.

```tsx
import { alertMessages, useBUIMessages } from '@internal/ui-messages';

const messages = useBUIMessages(alertMessages);
return <Spinner aria-label={messages.loading} />;
```

Add the flat key (`alert.loading` here) to `BUIMessages` in
[`@backstage/ui`](../ui/src/messages.ts). The type check in
[`messages.test.ts`](../ui/src/messages.test.ts) catches drift in either
direction. This keeps private package references out of public declarations.

Use a single level of keys within each group. Messages have no interpolation,
plural rules, or markup. When wording depends on dynamic values, consider
accepting a complete label or formatter from the caller.

## Host integration

`BUIProvider` calls the host's optional `useTranslation` hook and shares its
lookup function across UI packages using a versioned React context. Without
a host, components use their own English strings.

The new frontend system exposes `buiTranslationRef` from `@backstage/plugin-app`.
It imports only the public message type for this ref. Its runtime catalog is
empty so newer UI components can supply defaults even with an older app plugin.
The app adapter treats a translation equal to its key as missing, matching
the default translation API. Custom translation APIs should return the key for
missing messages. A literal translation identical to the key also falls back
to the component default.
