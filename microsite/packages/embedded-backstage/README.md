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

## Attribution

The way an app is embedded (`src/embedded`, `src/catalog`) comes from
[astro-backstage-experiment](https://github.com/christoph-jerolimov/astro-backstage-experiment)
by Christoph Jerolimov, used with permission.
