# Embedded Backstage apps

Small Backstage apps, with demo data and without a backend, that the documentation embeds
in its pages. They need React 18, so they are built into a self-contained bundle in
`microsite/static/embedded-backstage` that the microsite loads in the browser. The microsite
itself stays on its own React version.

```sh
yarn workspace @backstage-microsite/embedded-backstage build
```

The microsite `start` and `build` scripts run this first. In a page, use the
`EmbeddedBackstageApp` component of the microsite:

```mdx
import EmbeddedBackstageApp from '@site/src/components/EmbeddedBackstageApp';
import { catalog, demoCatalog } from '@backstage-microsite/embedded-backstage/features';

<EmbeddedBackstageApp features={[catalog, demoCatalog]} />
```

## Temporary patch of `@backstage/catalog-client`

The demo catalog uses the in-memory catalog client of Backstage. In the published `1.16.5`
it ignores every key after one with a list of values in a filter, for example when
filtering by several kinds and an owner. The fix is
[#37964](https://github.com/backstage/backstage/pull/37964). Until a release includes it, the
microsite applies it as a Yarn patch: `resolutions` in `microsite/package.json` and
`microsite/.yarn/patches/@backstage-catalog-client-npm-1.16.5-*.patch`. Remove both, and
run `yarn install` in `microsite`, once a version with the fix is in use.
