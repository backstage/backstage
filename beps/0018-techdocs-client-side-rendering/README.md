---
title: Client-Side TechDocs Rendering
status: implementable
authors:
  - '@schultzp2020'
owners:
  - '@backstage/techdocs-maintainers'
project-areas:
  - techdocs
creation-date: 2026-12-02
---

# BEP: Client-Side TechDocs Rendering

- [Summary](#summary)
- [Motivation](#motivation)
  - [Goals](#goals)
  - [Non-Goals](#non-goals)
- [System Overview](#system-overview)
- [Proposal](#proposal)
  - [Publishing](#publishing)
  - [Rendering](#rendering)
  - [Cross-origin isolation](#cross-origin-isolation)
  - [Dynamic plugin packages](#dynamic-plugin-packages)
  - [Modules and addons](#modules-and-addons)
  - [Serving and authorization](#serving-and-authorization)
  - [Search](#search)
  - [Local development](#local-development)
- [Design Details](#design-details)
  - [API Design](#api-design)
    - [MarkdownModuleBlueprint](#markdownmoduleblueprint)
    - [MarkdownAddonBlueprint](#markdownaddonblueprint)
    - [Reader hooks](#reader-hooks)
    - [Annotations](#annotations)
    - [Configuration](#configuration)
    - [Snapshot manifest](#snapshot-manifest)
    - [CLI](#cli)
    - [Versioning and stability](#versioning-and-stability)
  - [Source snapshot format](#source-snapshot-format)
  - [Pipeline](#pipeline)
  - [Sanitization](#sanitization)
  - [MDX module](#mdx-module)
  - [Addon API](#addon-api)
  - [Failure matrix](#failure-matrix)
  - [Reader behavior](#reader-behavior)
- [Limitations and Open Questions](#limitations-and-open-questions)
- [Release Plan](#release-plan)
- [Dependencies](#dependencies)
- [Alternatives](#alternatives)
- [Future Work](#future-work)
- [Appendix: Illustrative modules](#appendix-illustrative-modules)

## Summary

This BEP proposes publishing the documentation source and rendering it in the browser, replacing the parse engine with [Sätteri](https://github.com/bruits/satteri), a Rust plus WebAssembly [Markdown and MDX](https://mdxjs.com/) pipeline with a JavaScript plugin API. TechDocs today pre-renders documentation to static HTML at build time and ships that HTML inside a shadow DOM.

- One pipeline (Sätteri) at publish time (in Node) and at read time (the browser) replaces unified/remark/rehype for both stages.
- The reader renders the published source in the browser. No documentation content is evaluated as code, at publish time or in the browser.
- Rendering uses a [HAST](https://hast.dev/)-to-React renderer. Modules that need visuals (syntax highlighting, [Mermaid](https://mermaid.js.org/), [KaTeX](https://katex.org/), [PlantUML](https://plantuml.com/), [MDX](https://mdxjs.com/)) ship as installable frontend modules, kept separate from a small text-only core.
- The existing HTML renderer, publishing pipeline, and defaults are unchanged. Source rendering is opt-in per entity, with a full migration path for adopters.
- Source rendering requires a cross-origin-isolated app. That is an adopter opt-in cost paid only by enabling source rendering; the default (legacy HTML) is unaffected. See [Cross-origin isolation](#cross-origin-isolation).

Prior work exists for the publishing and rendering model ([#36056](https://github.com/backstage/backstage/pull/36056)); this BEP specifies the target design.

## Motivation

1. **In-browser parsing costs.** Parsing source in the browser with unified/remark/rehype costs megabytes of JavaScript per docs page. Replacing it with a Rust/WASM pipeline cuts parse time and bundle weight; the one shared pipeline serves the publisher and the reader today and stays shared after the swap.
2. **Shadow DOM remains.** Legacy pages still ship inside the shadow-DOM wrapper. The source-rendered path removes the wrapper by parsing and rendering from the same source the publisher copies.
3. **[mkdocs-material](https://squidfunk.github.io/mkdocs-material/) reached end-of-life in November 2026.** Critical fixes ended in November 2026, and the theme's creator is pivoting to a next-generation generator; whatever the generator does next, the reader should render from source it owns rather than generator-specific HTML.
4. **Addons are weak.** Because addons decorate a final tree rather than plug into parsing, transforms like TOC extraction and search highlighting are fragile. A pipeline with first-class plugin registration fixes this for every reader feature at once.
5. **Sätteri is on a credible production path.** [Astro 6.4](https://astro.build/blog/astro-640/) ships `@astrojs/markdown-satteri` as an opt-in processor and states the intent to make it the default in a future major version; the Astro and Cloudflare docs sites now build with it, shaving over a minute off build time. Sätteri also builds in features that unified requires plugins for (directives, [GFM](https://github.github.com/gfm/), math).

### Goals

- Publish documentation source (`.md`/`.mdx`, assets, navigation, manifest) alongside or instead of HTML, using the migration configuration.
- Render published source in the browser with Sätteri.
- Match the existing reader's feature set: tables, task lists, footnotes, admonitions, collapsible details, tabs, emoji aliases, syntax highlighting, Mermaid, KaTeX, sanitized raw HTML.
- Keep a small text-only built-in core. Syntax highlighting, Mermaid, KaTeX, PlantUML rendering, and MDX ship as installable, lazy-loaded modules through the new frontend system.
- Sanitize with an owned allowlist derived from the legacy [DOMPurify](https://github.com/cure53/DOMPurify) semantics, enforced as the final, non-optional pipeline stage, with a pinned conformance suite against the legacy implementation.
- Document the cross-origin isolation header recipe and migration guidance so adopters can enable source rendering deliberately.
- Define explicit, documented failure behavior with no silent degradation paths, plus a complete publishing × rendering behavior matrix.
- Ship documentation, a migration guide, and a config reference with the feature.

### Non-Goals

- Removing the HTML renderer or the shadow DOM wrapper. That is a separate, later BEP after source rendering is adopted.
- Executing arbitrary doc-authored JavaScript. Untrusted MDX expressions, imports, and exports stay inert in v1. An opt-in sandboxed module may follow (see [Future Work](#future-work)).
- Generator work. MkDocs, Zensical, and the MDX build engine are out of scope; generator migration is tracked separately. This BEP only publishes and renders source, engine-agnostically.
- Changing search architecture. Search stays computed at publish time into the existing collator format.
- Author CSS or arbitrary HTML styling in source-rendered pages.
- Server-side rendering of source pages.
- Supporting the old frontend system in this BEP.
- Silently falling back to the legacy renderer when source rendering is selected but unavailable.

## System Overview

```mermaid
flowchart LR
  subgraph PW[Publish time, Node]
    A[Docs repo] --> B[techdocs-cli / backend]
    B --> C[Sätteri WASI: validate, manifest, search index]
    C --> D[(Publisher storage)]
  end
  subgraph R[Read time, browser]
    D --> E[TechDocs reader]
    E -->|raw page via FetchApi| G[Sätteri WASM, lazy]
    G -->|sanitized HAST| H[hast to React renderer]
    H --> I[DOM without shadow DOM]
  end
```

One pipeline implementation at publish time and read time. Enabling source rendering requires a cross-origin-isolated app; the default HTML path needs none of it.

## Proposal

### Publishing

Publishing is configured under `techdocs.migration`:

```yaml
techdocs:
  migration:
    publishing: legacy | dual | source # default: legacy
    rendering: legacy | opt-in | prefer-source | source # unset preserves the current reader
```

- `legacy`: today's behavior, unchanged default.
- `dual`: publish both the HTML build and the source snapshot.
- `source`: publish only the source snapshot.

The snapshot contains the raw `.md`/`.mdx` pages, copied assets (size-capped), the navigation (`techdocs.yaml` or MkDocs `nav`), the manifest (`_techdocs/source/manifest.json`), and a source search index. Size limits: 1 MB per page, 10 MB per asset, and a combined 100 MB / 10,000 files per site (pages and assets together). Enforcement happens at publish time (the snapshot is rejected with diagnostics) and again in the reader before an asset body is fetched.

Publish-time work runs through Sätteri's WASI build in Node (see [Dependencies](#dependencies) for why not native binaries): navigation validation, manifest generation, search index extraction. Documentation content is parsed as data. It is never evaluated as code at publish time. The legacy generator still runs for `legacy` and for the HTML half of `dual`, under its existing trust model; the no-evaluation guarantee scopes to the source path.

Pages are published verbatim. Normalization of MkDocs Material shorthand (`!!! note`, `=== "Tab"`) happens in the reader's core plugin set, not in the publisher, so local preview and the published snapshot render identically.

Per-entity opt-in for source rendering uses a dedicated annotation, distinct from the generator-selection annotation:

```yaml
metadata:
  annotations:
    backstage.io/techdocs-rendering: source
```

One signal, resolved at publish time: the publisher evaluates `backstage.io/techdocs-rendering: source` (any other value or absent = not opted in) and writes the result into the snapshot as `optedIn`. The reader never merges annotation and snapshot flags; it reads `optedIn` from the manifest. This also fixes disclosure mechanics: consent is recorded once, at publish.

A publishing × rendering compatibility matrix, including old clients and rollback, is specified in [Failure matrix](#failure-matrix).

### Rendering

The frontend reader supports four rendering modes:

- `legacy`: HTML renderer (current behavior).
- `opt-in`: source rendering for entities whose snapshot records `optedIn: true`; otherwise HTML. The snapshot is written at publish time from the `backstage.io/techdocs-rendering` annotation; there is no runtime precedence chain.
- `prefer-source`: source rendering when a snapshot is available; otherwise HTML.
- `source`: source rendering required; explicit error otherwise. Absolute: does not consult `optedIn`.

When `rendering` is unset, no source requests are made.

Source-rendered pages work in three steps:

1. The page fetches the raw source with `FetchApi` (same authentication as the docs routes) and parses it in the browser with Sätteri, loaded lazily on first source render. Requires [cross-origin isolation](#cross-origin-isolation).
2. The tree is rendered to React with a hast-to-React renderer (`react-markdown`-style node registry). No raw HTML injection for core output.
3. Modules (highlighting, Mermaid, KaTeX, MDX) render their constructs through the same registry.

In `dual` publishing the reader offers a "View as" toggle between HTML and Markdown. The toggle renders only when both artifacts exist, and it is driven by a shareable `techdocs-preview` URL parameter.

### Cross-origin isolation

The browser artifact upstream today (`@bruits/satteri-wasm32-wasi`) is a `wasip1-threads` build: shared memory and a worker pool, so a `SharedArrayBuffer` is required. Creating a shared buffer requires the document to be cross-origin isolated. Whether a single-threaded artifact works without one is verified before implementation starts (the isolation precondition, [Release Plan](#release-plan)); the header recipe below is required only while the threads build is the only browser option.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: credentialless

Content-Security-Policy: script-src 'wasm-unsafe-eval'; worker-src 'self' blob:
```

- Only `same-origin` COOP with a `credentialless` or `require-corp` COEP sets the browsing context group to cross-origin isolated and unlocks `SharedArrayBuffer`. `same-origin-allow-popups` is not a substitute; it never yields `crossOriginIsolated: true`.
- `COOP: same-origin` severs `window.opener` for cross-origin popups, so the default OAuth popup sign-in flow breaks on pages served with these headers. Adopters enabling source rendering need redirect-based auth or a popup-agnostic provider flow, or they wait for a threads-free Sätteri build.
- `credentialless` lets cross-origin assets without CORP headers load (no credentials sent), and is supported in Chromium 96+ and Firefox 119+. Safari does not support it; Safari adopters need `require-corp`, which also requires every cross-origin no-cors asset to carry CORP or CORS, so embeds like Grafana panels without CORP will break.
- The app's CSP also needs `script-src 'wasm-unsafe-eval'` for WASM instantiation, plus `worker-src 'self' blob:` for the parser worker; cross-origin dynamic plugin remotes also need their origin in `script-src`.
- The blast radius is the whole top-level document, not just docs pages: with `require-corp`, every CORP-less asset breaks: catalog icons and avatars, external fonts, telemetry beacons, cross-origin dynamic plugin remotes, and embeds like Grafana panels; `credentialless` avoids the CORP requirement by sending no credentials cross-origin instead. The migration guide treats `credentialless` as the default and requires an audit of these resource classes.
- Adopters pay this cost only when they enable source rendering; the default (legacy HTML) is untouched and no headers are required.
- When source rendering is configured, `techdocs-cli serve` and backend startup log a warning stating what the operator must confirm (isolation headers in front of the frontend). The backend cannot detect runtime headers through a reverse proxy; the reader itself detects missing isolation at runtime and shows explicit setup instructions rather than an error page wrapped around a broken parse.
- `prefer-source` keeps its data-level fallback (missing snapshot renders HTML).
- A threads-free Sätteri build (single-threaded WASM, no `SharedArrayBuffer`) would remove the COOP/COEP requirement entirely. The upstream issue proposing Workers-compatible builds ([bruits/satteri#132](https://github.com/bruits/satteri/issues/132)) is closed; single-threaded artifacts are not on an announced roadmap, so the migration guide must state the OAuth and embed caveats up front. This is the largest adoption risk, which the isolation precondition tests before implementation starts.

Moving isolation to the adopter's deployment avoids iframe and `postMessage` machinery and keeps the parser in the same document and CSP as the rest of the app.

### Dynamic plugin packages

Modules and addons can ship as loadable [dynamic frontend plugins](https://backstage.io/api/stable/modules/_backstage_frontend-dynamic-feature-loader.html) from `@backstage/frontend-dynamic-feature-loader`, so adopters can install them without rebuilding or redeploying the app. Dynamic registration follows the same discovery path as other dynamic plugins (backend service lookup at app load); an app restart is the documented activation path for a new module, and registration failures surface as startup diagnostics. This constrains the API:

- Blueprints are the interface dynamic bundles export. `backstage-cli package bundle` builds the module-federation remote; the bundle exports the frontend module (with its `MarkdownModuleBlueprint`/`MarkdownAddonBlueprint` extensions) as an exposed module.
- Shared scope is deliberate: React, the app shell, and core plugin APIs are externals; heavy dependencies (Expressive Code, Mermaid, KaTeX) stay inside the module's lazily imported chunk and never reach the host bundle.
- Registration conflicts found at dynamic load time (a bundle after app start registering a name that already exists) surface as startup diagnostics with the conflicting name instead of crashing the app shell.
- Modules must not reach into host app internals outside the shared scope; anything they need comes through the addon/module contracts. CI builds at least one module as a dynamic bundle and runs the conformance corpus against it, so static and dynamic loading paths cannot drift.
- Versioning: dynamic bundles resolve the addon/module API version they declare. The API stays `@alpha` until two real adapters plus the dynamic-bundle conformance job exist, then promotes to stable.
- The publish pipeline and source artifacts ship with `techdocs-backend` and are unaffected by frontend dynamic loading. No dynamic backend infrastructure is required, and `techdocs-backend` itself is not assumed to be dynamically loaded.

### Modules and addons

The reader splits capabilities into three layers:

- **Core (built-in):** GFM (tables, task lists, `strikethrough`), footnotes, admonitions, collapsible details, tabs, emoji aliases, and the sanitize allowlist. Text-only, no heavy dependencies, ships in the base plugin.
- **Modules (installable, opt-in, lazy-loaded):** syntax highlighting ([Expressive Code](https://expressive-code.com/)), [Mermaid](https://mermaid.js.org/), [KaTeX](https://katex.org/), [PlantUML](https://plantuml.com/) rendering, [MDX](https://mdxjs.com/). Modules are new frontend system frontend modules registering through a new `MarkdownModuleBlueprint` (see [MarkdownModuleBlueprint](#markdownmoduleblueprint)); each is a Sätteri mdast/hast plugin bundle plus React components. If a module is missing, its construct renders as inert content (for example, PlantUML renders as a code block).
- **Addons (app-level customization, trusted code):** `MarkdownAddonBlueprint` (unchanged API: toolbar/settings/navigation/TOC/content slots, link/image/table/code overrides, transforms before sanitization). Addons are trusted application code registered once per app.

Doc-facing custom components resolve through a component registry provided by frontend modules: a doc writing `<MyWidget>` references a registered name; the app decides what that renders. Duplicate names are a configuration error.

### Serving and authorization

The source snapshot is stored in the publisher storage like other TechDocs artifacts and is served to readers through the Backstage backend:

- Snapshot assets are served only through the backend docs path; nothing reads storage directly. When the permissions framework is in use, the decision is the same one the HTML docs routes make today (catalog entity visibility for the target entity); this BEP does not introduce a new permission. If a dedicated docs-read permission is needed, that belongs in follow-up work with the permissions framework.
- Snapshot responses carry `Cache-Control: private` and `etag` for content-addressed assets; the manifest is fetched with the same freshness semantics as the current reader. Shared caches must not hold snapshot bodies.
- Content-length and asset-count limits are enforced at the reader.
- `dual` mode requires every publisher implementation to persist both artifact sets. External publishers that only implement HTML remain supported in `legacy` mode; the compatibility statement and a custom-publisher checklist ship with the docs.
- Migration `source` mode with a publisher that cannot persist source artifacts fails validation at publish time with an error.
- Publication is atomic per run: objects upload under content-addressed names, the manifest uploads last, and a publish that fails partway leaves the previous generation active. Concurrent publishers may interleave, so the manifest must reference a self-consistent generation: every object it names either exists or the previous manifest remains valid. Publishers that cannot offer this behavior, including static-site storage without a conditional pointer flip, fail validation in source modes.

Source publishing changes the disclosure model: raw Markdown, comments, front matter, and copied assets become readable by anyone who can read the docs, including content MkDocs strips from the rendered HTML. Adopters must treat the source tree as public to docs readers. The migration guide and the publish command warn accordingly, and per-entity publishing is tested for private repositories across all three modes.

### Search

Search stays publish-time. Sätteri in Node extracts headings and text from the snapshot into a source search index with the same schema and packaging as the legacy collator. The legacy index keeps its fixed path (`search/search_index.json`); the source index publishes at `_techdocs/source/search_index.json`. Apps serving source-rendered pages configure the techdocs collator against the source path; in `dual`, the reader uses the index matching the artifact in effect. Divergence between the two indices, when both are published, is reported at publish time. Reader-side search highlighting uses selection-and-offset ranges.

Addon transforms that change searchable text run in both the publisher and the app. Those transforms ship in `@backstage/plugin-techdocs-common`, the one package shared by the publisher and the app, so both sides always run the same code at the same version. The manifest records the package version; the reader warns when a deployed app's version differs from the version that indexed the snapshot. Search-affecting addon transforms that are not expressible in that package have no supported API; portable transforms must be pure `(node) => node` functions without closures over app state. The conformance corpus includes a heading-anchor / deep-link parity check across both artifacts (the same target links reach the same heading in HTML and Markdown rendering) and a verified path through a redirect strategy for already-indexed links.

### Local development

`techdocs-cli serve --publishing source` (or `dual`) previews source rendering with live reload, without MkDocs. Non-default module sets can be developed against the embedded app.

## Design Details

### API Design

All new blueprints and APIs ship `@alpha` and are subject to the promotion rules in [Versioning and stability](#versioning-and-stability).

#### `MarkdownModuleBlueprint`

Modules contribute pipeline plugins and React components. A module is a frontend module that exports one blueprint instance:

```ts
export const mermaidModule = MarkdownModuleBlueprint.make({
  name: 'mermaid',
  params: {
    // Sätteri plugin bundles, run in pipeline order. Called per document;
    // the returned plugin objects are fresh and may close over per-page state.
    mdastPlugins: () => [mermaidMdast],
    hastPlugins: () => [mermaidHast],
    // Registry of names the module exposes to MDX/JSX and markers it emits.
    // Names are global to the app; duplicates are a startup configuration error.
    // Each entry carries its lazy loader and the props schema for that one component.
    components: {
      Mermaid: {
        loader: () => import('./MermaidDiagram'),
        // Validates props on this component at the renderer boundary.
        // URL-bearing props (src, href, url, action) are forbidden unless declared here.
        props: z.object({ chart: z.string().max(100_000) }),
      },
    },
    // Code-block languages this module renders. Syntactic sugar over the marker
    // dispatch contract: each entry expands into a registered component and a
    // code-fence handler. `loader` is lazy-loaded on first render.
    codeBlocks: [{ language: 'mermaid', component: 'Mermaid' }],
    // Element/attribute surface the module emits. A request merged into core's
    // allowlist, capped by a core deny-list the module cannot widen (script, style,
    // iframe, on*, srcset, foreignObject, use, image). Violations are startup errors.
    allowedSurface: [
      'div',
      'svg',
      'g',
      'path',
      'rect',
      'text',
      'defs',
      'marker',
    ],
    // Fallback rendered when the module is missing or a construct is unsupported.
    inertFallback: 'codeblock', // 'codeblock' | 'text'
  },
});

// Aggregation API, mirroring the addon side
export const techdocsMarkdownModulesApiRef = createApiRef<{
  getModules(): TechDocsMarkdownModule[];
}>({ id: 'plugin.techdocs.markdown-modules' });

// Module params, collected across installed frontend modules (one per MarkdownModuleBlueprint):
export type TechDocsMarkdownModule = {
  name: string;
  mdastPlugins: () => MdastPlugin[];
  hastPlugins: () => HastPlugin[];
  components: Record<
    string,
    {
      loader: () => Promise<{ default: ComponentType<unknown> }>;
      props: z.ZodTypeAny;
    }
  >;
  codeBlocks: Array<{ language: string; component: string }>;
  allowedSurface: string[];
  inertFallback: 'codeblock' | 'text';
};
```

Contract:

- Registration is app-level; duplicates are configuration errors surfaced at frontend startup.
- Module dispatch is the marker contract: the module's hast plugin emits a marker element carrying a JSON-encoded props object (for example `data-module="mermaid"` and `data-props="{...}"`); the renderer decodes it and validates against that component's `props` schema. Unknown or invalid props are dropped with a diagnostic.
- `codeBlocks` is sugar over the marker contract for code-fence constructs; MDX and one-shot directive constructs use the marker path directly.
- Module-declared surfaces merge with core's allowlist. The merged allowlist applies to the whole document, including author-written raw HTML; there is no per-node provenance in v1. A core deny-list no module may widen (script, style, iframe, event handlers, `srcset`, `foreignObject`, `use`, `image`) and a collision check make violations startup configuration errors instead of silent sanitizer races.
- Sanitize passes marker elements and their payload attributes through to renderer dispatch; the renderer renders `inertFallback` when the module is missing or the construct is unsupported.
- URL-bearing props are rejected unless declared for the component. Factories run per document; modules may hold no global state.

#### `MarkdownAddonBlueprint`

The existing addon surface matches the shape published as `@alpha` on the prior-work branch. It is not on `master` yet; it lands with the implementation of this BEP:

```ts
export type TechDocsMarkdownAddon = {
  slots?: Array<{
    location:
      | 'toolbar'
      | 'settings'
      | 'before-content'
      | 'after-content'
      | 'navigation'
      | 'toc';
    component: ComponentType;
  }>;
  components?: Partial<
    Record<
      'a' | 'img' | 'pre' | 'table' | 'code',
      ComponentType<TechDocsMarkdownComponentProps>
    >
  >;
  codeBlocks?: Array<{
    language: string;
    loader: () => Promise<{ default: ComponentType<TechDocsCodeBlockProps> }>;
  }>;
  // Transforms that affect search or navigation must run in both the publisher and the app.
  transforms?: TechDocsMarkdownTransform[];
};

export type TechDocsMarkdownComponentProps = {
  node: TechDocsMarkdownNode;
  children?: ReactNode;
  defaultComponent: ReactNode;
};
export type TechDocsCodeBlockProps = { code: string; language: string };
```

Two corrections at promotion time: `defaultComponent` is `ComponentType` in this design (the published `ReactNode` cannot be invoked as a fallback renderer), and the portable transforms converge on the `(node) => node` shape described in [Search](#search). The `transforms` field carries a portability contract across publish and read time.

#### Reader hooks

Trusted addons read structured reader state through the published hooks, unchanged:

```ts
type TechDocsDocument = {
  entityRef: CompoundEntityRef;
  path: string;
  title: string;
  headings: TechDocsHeading[];
  navigation: TechDocsNavigation[];
  sourceUrl?: string;
};

type TechDocsSelection = {
  text: string;
  startLine?: number;
  endLine?: number;
};

const doc = useTechDocsDocument(); // throws outside the Markdown reader
const sel = useTechDocsSelection(); // throws outside the Markdown reader
```

#### Annotations

```yaml
metadata:
  annotations:
    backstage.io/techdocs-rendering: source
```

Controls rendering consent only. `source` is the only value that changes behavior, and it matters at publish time: the publisher records `optedIn` in the snapshot, and the reader selects by app policy and that flag. There is no per-entity mode override; modes (`legacy`, `opt-in`, `prefer-source`, `source`) are app policy values in `techdocs.migration.rendering`.

#### Configuration

```yaml
techdocs:
  migration:
    publishing: legacy # legacy | dual | source, default legacy
    rendering: legacy # legacy | opt-in | prefer-source | source, default unset (no source requests)
  sanitizer:
    allowedIframeHosts: [] # ported to the HAST allowlist
```

Typed in `config.d.ts`, validated at backend startup, documented in the configuration reference, and mirrored in `techdocs-cli generate`/`serve` warnings.

#### Snapshot manifest

`_techdocs/source/manifest.json`, `version: 1`:

| Field           | Type                                       | Notes                                                                                                                                                                                             |
| --------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version`       | `1` (literal)                              | Unknown versions are a hard error                                                                                                                                                                 |
| `legacy`        | `boolean`                                  | HTML artifacts also exist (dual/legacy publishing)                                                                                                                                                |
| `optedIn`       | `boolean`                                  | Entity opted into source rendering                                                                                                                                                                |
| `title`         | `string` (≤ 1024)                          | Site title                                                                                                                                                                                        |
| `pages[]`       | `{ path, route, title, format, file }`     | `path` matches the source tree, `route` is the public site route; `format` is `markdown` \| `mdx`; `file` is the content-addressed `_techdocs/source/files/<sha256>.json` payload; ≤ 10,000 pages |
| `assets[]`      | `{ path, file }`                           | Same content-addressed storage for non-page files; ≤ 10,000 assets                                                                                                                                |
| `nav[]`         | recursive `{ title, path?, children[] }`   | Depth ≤ 30, nodes ≤ 20,000; entries must reference existing pages                                                                                                                                 |
| `diagnostics[]` | `string[]` (≤ 2048 chars, ≤ 1,000 entries) | Publish-time diagnostics surfaced to the reader                                                                                                                                                   |

The search index is published as a separate artifact and is not referenced by the manifest.

#### CLI

```bash
techdocs-cli generate --publishing <legacy|dual|source>
techdocs-cli serve    --publishing <dual|source> [--source-dir <dir>]
techdocs-cli migrate-config --source-dir <dir>
```

`generate` always succeeds on valid input; invalid configuration fails with diagnostics. `serve` exits on rebuild failure only for `source` mode; otherwise it serves the last successful build. `migrate-config` writes `techdocs.yaml` from supported MkDocs settings and reports unsupported keys as diagnostics.

#### Versioning and stability

- All new blueprints and APIs ship `@alpha`; `@backstage/plugin-techdocs-react` keeps its existing alpha policy.
- Promotion to stable requires: two real module adapters in-tree, the dynamic-bundle conformance job green, and the cross-runtime (app + CLI) conformance corpus green for at least one release cycle.
- Within the alpha series, changes must be additive; breaking changes bump the blueprint `dataRef` id (e.g. from `techdocs.markdown-module` to `techdocs.markdown-module.v2`).
- The manifest schema is versioned independently of the package API; unknown versions always return an error.

### Source snapshot format

The snapshot is a versioned, data-only format:

- `_techdocs/source/manifest.json`, as specified under [Snapshot manifest](#snapshot-manifest). Unknown versions return an error instead of falling back to HTML.
- Pages published verbatim as JSON envelopes (`{ markdown }`) with content-addressed hashes as filenames; MDX pages publish the same way.
- Assets copied with integrity-checked names; unsupported asset types dropped with diagnostics.
- Reader resolves page and asset references within the snapshot only. Paths escaping the snapshot root (`..`, absolute paths) are rejected; navigation entries must reference existing pages.

### Pipeline

```mermaid
flowchart LR
  A[.md / .mdx] --> B[Sätteri mdast] --> C[core mdast plugins] --> D[modules]
  D --> E[Sätteri hast] --> F[core hast plugins] --> G[modules]
  G --> H["sanitize (always last)"] --> I[hast to React] --> J[reader]
```

Publish time and read time run the same pipeline stages, including the shorthand normalization in the core plugin set. Output divergence between the two paths is caught by the shared conformance corpus.

### Sanitization

- Owned allowlist HAST plugin, derived from the legacy reader's DOMPurify semantics (`plugins/techdocs/src/reader/transformers/html`), extended for TechDocs requirements (heading IDs, disabled task-list inputs, table attributes, admonition and tab markup, `aside` elements).
- Everything else dropped: scripts, styles, event handlers, `srcset` smuggling, unknown protocols (`javascript:`, bounded `data:` images only).
- The allowlist is a closed, versioned table shipped as a checked-in artifact (tags, attributes, per-attribute protocol policy), with an explicit upgrade policy. Conformance diffs the two allowlists plus rendered output on a hostile corpus (dangerous markup, namespace confusion, mXSS-shaped payloads); divergences require sign-off from techdocs-maintainers.
- `techdocs.sanitizer.allowedIframeHosts` is honored through the HAST allowlist. The rest of the legacy sanitizer config surface carries over: `allowedCustomElementTagNameRegExp`, `allowedCustomElementAttributeNameRegExp`, `additionalAllowedURIProtocols`. The custom-element regular expressions are deprecated in favor of modules (custom elements become doc-registered components under this design).
- Modules declare the element/attribute surface they emit; the merged allowlist is a union and applies to the whole document, including author-written raw HTML. The declared surface may not widen the core deny-list (script, style, iframe, event handlers, `srcset`, `foreignObject`, `use`, `image`); violations are startup errors. Module declarations that add URL- or event-carrying primitives require maintainer review and conformance attack cases.
- Component output is outside the HAST sanitize boundary (components render after it). Modules that produce raw HTML or SVG (Mermaid, KaTeX, template output) must use hardened defaults (Mermaid `securityLevel: 'strict'`, KaTeX `trust: false`, no remote fetches) and ship their own attack cases in the conformance corpus; the corpus covers registered-component output, not only the tree.
- Sanitize always runs last on the HAST tree and cannot be disabled by a module or an addon. The sanitize pass does not inspect rendered components; it passes marker elements through to renderer dispatch.
- Mermaid and KaTeX have input-size limits; expensive renderers load on demand.
- PlantUML remains a code block unless the application installs a trusted renderer module.

### MDX module

- `.mdx` pages parse in Sätteri's MDX mode; JSX with literal attributes maps to registered components.
- `{expressions}`, `import`, and `export` are parsed but inert: never evaluated, never executed. Pages containing them render their inert form plus a diagnostic with the construct's source line (`docs/index.mdx:12`), rendered as a dimmed, always-visible badge that expands on click; the same text is available in the author-facing preview. At most 20 diagnostics per page; the badge never shows expression source, only the construct kind and line; diagnostic text is plain (no markup).
- No `mdx.components.js`-style document-supplied component mapping. No repository code is loaded, at publish time or in the browser.
- Arbitrary doc-authored JS is Future Work, behind a sandboxed opt-in module (see [Future Work](#future-work)).

### Addon API

`MarkdownAddonBlueprint` keeps its API (see [API Design](#markdownaddonblueprint)): slots, link/image/table/code overrides including construct-level overrides, transforms before sanitization, code-block loaders. Addons are trusted application code.

The blueprint's earlier overload is split along trusted and doc-facing lines: module registration moves to `MarkdownModuleBlueprint`, addons keep app-level customization, and the doc-component name registry is a module-provided map consumed by the addon layer. The split is the stable public seam.

### Failure matrix

Publishing modes (`publishing: legacy | dual | source`) crossed with rendering (`legacy | opt-in | prefer-source | source`, unset means legacy with no source requests):

| Condition                                                | `legacy` rendering      | `opt-in` rendering | `prefer-source` | `source`       |
| -------------------------------------------------------- | ----------------------- | ------------------ | --------------- | -------------- |
| No source snapshot exists                                | HTML                    | HTML               | HTML            | Explicit error |
| Snapshot exists, `optedIn: false`                        | HTML                    | HTML               | Source          | Source         |
| Snapshot exists, `optedIn: true`                         | HTML                    | Source             | Source          | Source         |
| Snapshot malformed / wrong version                       | HTML (snapshot unused)  | Explicit error     | Explicit error  | Explicit error |
| Authorization failure (entity not visible to the reader) | HTML (current behavior) | Explicit error     | Explicit error  | Explicit error |
| Sätteri fails to load or isolation missing               | HTML                    | Explicit error     | Explicit error  | Explicit error |
| Reader app too old for the snapshot format               | HTML (snapshot unused)  | Explicit error     | Explicit error  | Explicit error |

In `legacy` and absent app policy, no source requests are made at all. The toggle renders only when both artifacts exist (`dual` publishing). `opt-in` never delivers source without the snapshot's consent flag; `prefer-source` falls back to HTML only on genuinely absent data; `source` is absolute. Old reader clients ignore the snapshot and keep HTML when HTML artifacts exist; a `source`-only entity with no HTML artifacts is an explicit error, not an empty page. The recommended migration configuration is `dual` publishing with `legacy` rendering, so nothing changes for existing installations until an adopter opts in and its docs ship the source snapshot.

Rollback is a config change: set `rendering` back to `legacy` (or unset). HTML artifacts are unaffected and continuously rebuilt while in `dual`.

### Reader behavior

- Errors and progress render with `ResponseErrorPanel` and `Progress`; strings ship with reader theming (CSS variables, no shadow DOM on source pages).
- Analytics: page render, "View as" toggle, and source or module load failure emit analytics events.
- Accessibility: the "View as" toggle is keyboard reachable, the focused artifact is announced to screen readers, render errors are announced to screen readers, and focus returns to the toggle after switching artifacts.
- Empty state: when `index.md` is missing, the reader generates a navigation landing page.
- Strings: reader chrome ships in English in v1; extraction follows the existing Backstage message-format conventions when they land for the new frontend system.

## Limitations and Open Questions

- **Browser support.** Source rendering requires a cross-origin-isolated document. `credentialless` is available in Chromium 96+ and Firefox 119+; Safari requires `require-corp`. The reader detects missing isolation at runtime and shows explicit setup instructions; older engines keep legacy rendering via config. A threads-free build would remove even this, and no such artifact is on the upstream roadmap.
- **Sätteri maturity.** 0.11.x, breaking changes on minor bumps. This BEP pins the exact then-current release at implementation time (the exact version will be pinned when the alpha branches), upgrades via deliberate dependency PRs, and pre-agrees the rollback: if the WASM spike fails, the design pivots to running Sätteri at publish time feeding the tree to the same HAST-to-React reader (see Alternative A) without changing the reader contract or the migration model.
- **Feature parity is a claim until measured.** The alpha ships parity on a corpus of real documentation sites (including accessibility, links, assets, and visual diffs) before any default change; divergences are documented as deliberate incompatibilities or fixed.
- **Search index parity.** Dual-mode adopters get both indices; source-only adopters get the source index only. Collator behavior on the source index needs a validation note per engine.
- **Source disclosure.** Enabling `source` or `dual` publishing makes raw Markdown, comments, front matter and copied assets readable by anyone who can read the docs, including `<!-- TODO -->`-style comments MkDocs strips from HTML output, regardless of per-entity rendering annotations. Adopters who cannot accept that must keep the entity on `legacy` publishing; the annotation controls rendering consent, not disclosure.
- **Generator interplay.** Generators that do not yet publish source fail validation in source modes rather than silently publishing legacy-only output. The diagnostics in this BEP own the per-mode failure policy. Source collection is a named seam (the publisher's artifact inputs); the supported-syntax × generator capability matrix and navigation behavior per engine ship with implementation, driven by the generator effort already tracked separately.

## Release Plan

Rollout follows the Backstage version policy: nothing ships broken, APIs graduate from `@alpha` to stable after they prove themselves, and no stable surface is removed without a deprecation window. The legacy HTML reader stays the stable contract until the default flips, so adopters on the stable path see no breakage. If the alpha reveals design-level problems, iteration stays behind the migration flags.

Once this BEP merges, the work starts with verification, not code:

- **Isolation precondition.** Load `satteri` in a non-isolated page and record the exact failure mode of the browser artifact (parse error, buffer constructor error, missing worker, etc.). Confirm on the pinned release that the browser output requires `crossOriginIsolated: true`, or identify an artifact that does not. The migration guide and the cost model in this BEP are rewritten based on the result; if a threads-free artifact exists or is published, the COOP/COEP recipe is deleted.
- **HAST capture spike.** Prove a supported path from Sätteri's plugin-capable entry points to a serialized transformed, sanitized HAST tree on the pinned release, including MDX. If no supported path exists, obtain the upstream interface or pivot to Alternative A. Kill criterion: no working capture in 2 weeks.
- **Isolation feasibility spike.** Enable COOP/COEP on an adopter-like app end to end (Safari included explicitly): OAuth popup sign-in, embedded iframes (Grafana/YouTube), CORP-less assets, Firefox and Safari header requirements, CSP with `wasm-unsafe-eval`. Kill criterion: sign-in cannot be mitigated by redirect-based auth and no acceptable workaround exists; if hit, pick Alternative B (unified JS in the reader) instead of continuing with the browser build.
- **Packaging verification.** Verify `@bruits/satteri-wasm32-wasi` loads in the reader bundle with the app's CSP and asset pipeline; document artifact provenance and the exact `supportedArchitectures`/install steps for adopters building their own bundles.
- **Baseline benchmark.** Shared corpus, three pipelines (unified, Sätteri publish-time, Sätteri browser): parse+render latency (cold WASM fetch/compile and warm parse reported separately), bundle transfer, search parity, on a published hardware profile and workload definition so results are reproducible. Publish numbers in this BEP before the alpha work begins.

Once the verification work passes, the pipeline lands behind `techdocs.migration.*` with defaults unchanged, alpha API reports, and docs under `docs/features/techdocs/`. Adopter feedback gets published together with measured parity, isolation, and failure-mode results, and this spec adjusts from evidence. The alpha exits when the conformance suite is green, rebuild loops are absent with MkDocs and Zensical fixtures, parse+render is measured below 50 ms p50 with non-docs routes unaffected (under 5 MB additional transfer), one external adopter has run on `dual`, and no sanitizer divergences remain outstanding.

After the alpha proves out, source publishing becomes the default for new publishes once adoption and stability allow, with legacy publishing staying available. Removing the HTML renderer is a separate BEP after the flip plus a deprecation window.

## Dependencies

- **Sätteri:** (`satteri`, `@bruits/satteri-wasm32-wasi`, `satteri-expressive-code`; exact versions pinned when the alpha branches): MIT, pre-1.0. Node publish path uses the WASI build, not native binaries, to avoid a per-arch artifact matrix in adopter production images and CI. Native bindings may replace WASI in Node later behind the same interface. Because the browser package declares `cpu: ["wasm32"]`, adopters must install with `supportedArchitectures`:

  ```yaml
  # .yarnrc.yml
  supportedArchitectures:
    cpu: [current, wasm32]
  ```

  For npm: `npm install --cpu=wasm32 --os=linux` style flags, or an equivalent `overrides` entry. The alpha documentation verifies the exact bundler handling for the `.wasm` asset and any `node:` aliasing the napi-rs runtime needs.

- **Generator interplay:** this BEP is engine-agnostic and needs no changes from any generator effort. Engines that cannot publish source fail validation in source modes.
- **Sätteri plugin API volatility:** Modules import Sätteri plugin types, and Sätteri is pre-1.0. The blast radius is contained by the pinned dependency and the blueprint `dataRef` versioning policy; modules that need stability pin and declare their tested Sätteri range, and the blueprint test suite re-runs against supported ranges when Sätteri bumps. Hiding Sätteri types behind a capability-registry API is an open question for after v1.
- **`MarkdownAddonBlueprint`:** exists today only off prior work (a released `@alpha` on the PoC branch, not on master); this BEP specifies its stability bar for when it reaches master: promoted to stable once the module/addon split lands. Modules ship as `MarkdownModuleBlueprint` at `@alpha`.
- **New frontend system:** this BEP requires the new frontend system; the old frontend system is out of scope.

## Alternatives

### A. Publish-time transform, browser renders a pre-built tree

Sätteri runs at publish time in Node; the snapshot ships the transformed tree; the browser maps tree to React. No WASM in the browser, no cross-origin isolation, simplest security story, measured on the same corpus in the baseline benchmark.

We rejected this as the target because it duplicates the tree format as a new contract, keeps a publish-time bottleneck, and forfeits on-demand transforms. It is the pre-agreed rollback if the verification work fails, and the benchmark baseline.

### B. Shared unified/remark/rehype pipeline everywhere

One pure-JS pipeline at publish time and in the reader.

We did not choose this because it ships megabytes of JS into docs pages, parses more slowly than WASM, and keeps two implementations on the same codebase path with drift risk. It is the control in the baseline benchmark and remains a supported implementation behind the same snapshot contract if Sätteri disappoints.

### C. In-browser Sätteri with app-level isolation (chosen)

Sätteri runs in the main document. Cost: adopters who enable source rendering must serve `COOP: same-origin` plus `COEP: credentialless` (Chromium 96+, Firefox 119+) or `require-corp` (Safari and strictest stance), and add `script-src 'wasm-unsafe-eval'` to the CSP. Because `same-origin` COOP severs `window.opener`, adopters using OAuth popup sign-in need redirect-based auth, a popup-agnostic provider flow, or a threads-free Sätteri build. See [Cross-origin isolation](#cross-origin-isolation).

### D. Dedicated isolated route or iframe

Rejected on spec grounds: a document embedded in a non-isolated top-level document cannot be cross-origin isolated, `Cross-Origin-Opener-Policy` has no effect on `<iframe>` responses, and the isolation chain is top-level only. Chrome's [Document Isolation Policy](https://developer.chrome.com/blog/document-isolation-policy) may permit opt-in per-frame isolation on supporting browsers; which may make this alternative viable after v1.

### E. Silent fallback to legacy HTML when isolation is unavailable

Rejected: doubles tested paths and masks broken setups. The failure matrix is explicit instead.

### F. Arbitrary doc-authored MDX execution in v1 (sandboxed iframe)

Rejected for v1: unsafe-eval inside the frame, `postMessage` layout negotiation, and a phishing-adjacent embedding surface. Literal-attribute MDX covers the real use cases; the arbitrary-JS module is Future Work, explicitly opt-in.

### G. Do nothing

Rejected: the reader stays coupled to generator-specific HTML, shadow DOM remains, and addons stay DOM decorators through the mkdocs-material EOL.

## Future Work

- **Arbitrary-JS MDX module**: sandboxed iframe (`allow-scripts`, no `allow-same-origin`, own CSP), explicit opt-in, clear UI warning.
- **Threads-free WASI build**: if Sätteri supports single-threaded execution without `SharedArrayBuffer`, the app-wide isolation requirement disappears entirely; the header recipe goes away, but `script-src 'wasm-unsafe-eval'` remains necessary for WASM instantiation. Tracked as the preferred escape hatch.
- **Source publishing for other generators** (Zensical, MDX engine) once they implement the publication wrapper.
- **Raw source URLs** for agents and tooling (raised by @Sarabadu on #36056).
- **Switching the default to source publishing**, once the alpha meets its exit criteria. Legacy publishing stays available until the renderer removal; that switch is decided in this BEP rather than a follow-up.
- **HTML renderer removal BEP**.

## Appendix: Illustrative modules

These examples illustrate the module API shape and are not final.

### Syntax highlighting

[`satteri-expressive-code`](https://www.npmjs.com/package/satteri-expressive-code) already exists upstream, so the module is a blueprint around it:

```tsx
export const techdocsModuleExpressiveCode = createFrontendModule({
  pluginId: 'techdocs',
  extensions: [
    MarkdownModuleBlueprint.make({
      name: 'expressive-code',
      params: {
        hastPlugins: () => [
          expressiveCode({ themes: ['github-dark', 'github-light'] }),
        ],
        // spans and divs Expressive Code emits
        allowedSurface: expressiveCodeSurface,
        inertFallback: 'codeblock',
      },
    }),
  ],
});
```

### Mermaid

The mdast pass tags mermaid fences, the hast stage emits a marker node, and the reader lazy-loads the diagram component:

```tsx
MarkdownModuleBlueprint.make({
  name: 'mermaid',
  params: {
    mdastPlugins: () => [mermaidMdast], // tags mermaid code nodes
    hastPlugins: () => [mermaidHast], // emits <div data-module="mermaid" data-props='{"chart":"..."}'>
    codeBlocks: [{ language: 'mermaid', component: 'Mermaid' }],
    // one entry per component: { loader, props }
    components: {
      Mermaid: {
        loader: () => import('./MermaidDiagram'),
        props: z.object({ chart: z.string().max(100_000) }),
      },
    },
    allowedSurface: [
      'div',
      'svg',
      'g',
      'path',
      'rect',
      'text',
      'defs',
      'marker',
    ],
    inertFallback: 'codeblock',
  },
});
```

### MDX

MDX is declarative in v1: literal attributes map to registered components; expressions and imports/exports render inert with a diagnostic:

```tsx
MarkdownModuleBlueprint.make({
  name: 'mdx',
  params: {
    mdastPlugins: () => [mdxDeclarative],
    hastPlugins: () => [],
    // app-provided registry: Admonition, Tabs, and app-specific components.
    // Each entry: { loader, props } as specified in the API Design.
    components: mdxComponents,
    // element/attribute surface Admonition/Tabs emit
    allowedSurface: ['aside', 'details', 'summary', 'div', 'span'],
    inertFallback: 'text',
  },
});
```

Renderer dispatch follows one contract: the hast-to-React registry maps marker nodes (`data-module` plus JSON `data-props`) to the component registered under that name; `codeBlocks` entries expand code fences into the same marker path. MDX JSX elements take the marker path directly; mermaid and highlighting take the fence expansion. `inertFallback` covers the missing-module case for both paths.

### A custom MDX component

Adopters can expose custom components like `<MyWidget>` to docs authors. The trusted code lives in the app; the doc references the name. No pipeline plugins are needed for this case, so the module carries only the registry entry:

```tsx
// Inside the adopter's frontend module
export const myWidgetModule = createFrontendModule({
  pluginId: 'techdocs',
  extensions: [
    MarkdownModuleBlueprint.make({
      name: 'my-widget',
      params: {
        // Doc authors write <MyWidget entity="component:default/payments" />
        components: {
          MyWidget: {
            loader: () => import('./MyWidget'),
            props: z.object({ entity: z.string().max(253) }),
          },
        },
        inertFallback: 'text',
      },
    }),
  ],
});
```

```tsx
// MyWidget.tsx: receives only validated, literal props from the doc page
export function MyWidget({ entity }: { entity: string }) {
  const {
    entity: catalogEntity,
    loading,
    error,
  } = useAsync(() => fetchEntity(entity), [entity]);
  if (loading) return <Progress />;
  if (error) return <ResponseErrorPanel error={error} />;
  return <MyWidgetCard entity={catalogEntity} />;
}
```

```mdx
{/* In docs/index.mdx: the doc picks the component by name, nothing else */}

<MyWidget entity="component:default/payments" />
```

What the author can and cannot do:

- Can: literal attributes only (`string`, `number`, `boolean`), matching the component's `props` schema. Anything else on the element is dropped with a diagnostic.
- Cannot: pass URLs, refs, or callbacks; render arbitrary HTML; import or evaluate code. Those are not in the schema, so they are discarded before the component mounts.
- The component is the app's code and can use any Backstage API it wants (catalog, permissions, analytics) under the reader's authorization, exactly like any other app UI.

The registry is fed by frontend modules only (static or dynamic). Configuration cannot register components; it can only toggle a named component a module has already registered. Duplicate names from any source are a configuration error at startup.
