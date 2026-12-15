---
title: Client-Side TechDocs Rendering
status: provisional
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
  - [Client build as a registered generator](#client-build-as-a-registered-generator)
  - [Renderer extension point](#renderer-extension-point)
  - [Cross-origin isolation](#cross-origin-isolation)
  - [Modules and addons](#modules-and-addons)
  - [Serving and authorization](#serving-and-authorization)
  - [Search](#search)
  - [Local development](#local-development)
- [Design Details](#design-details)
  - [API Design](#api-design)
    - [MarkdownModuleBlueprint](#markdownmoduleblueprint)
    - [MarkdownAddonBlueprint](#markdownaddonblueprint)
    - [Renderer extension point API](#renderer-extension-point-api)
    - [Reader hooks](#reader-hooks)
    - [Configuration](#configuration)
    - [Snapshot manifest](#snapshot-manifest)
    - [CLI](#cli)
    - [Versioning and stability](#versioning-and-stability)
  - [Client snapshot format](#client-snapshot-format)
  - [Pipeline](#pipeline)
  - [Sanitization](#sanitization)
  - [MDX module](#mdx-module)
  - [Registered-expression registry](#registered-expression-registry)
  - [Trusted full-MDX tier](#trusted-full-mdx-tier)
  - [Failure matrix](#failure-matrix)
  - [Reader behavior](#reader-behavior)
- [Limitations and Open Questions](#limitations-and-open-questions)
- [Release Plan](#release-plan)
- [Dependencies](#dependencies)
- [References](#references)
- [Alternatives](#alternatives)
- [Future Work](#future-work)
- [Appendix: Illustrative modules](#appendix-illustrative-modules)

## Summary

This BEP proposes a client build for TechDocs: a registered generator that publishes the documentation source instead of, or alongside, a generated site, and a registered renderer in the frontend that parses and renders that source in the browser with [Sätteri](https://github.com/bruits/satteri), a Rust plus WebAssembly [Markdown and MDX](https://mdxjs.com/) pipeline. TechDocs today pre-renders documentation to static HTML at build time and ships that HTML inside a shadow DOM.

- The client build is a normal registered generator (`plugins/techdocs-node` `registerGenerator`), selected with the existing `backstage.io/techdocs-engine: client` annotation (default: `techdocs.generator.defaultEngine`), and installed as an optional backend module like any other engine.
- The reader picks a renderer from the published `engine` field in the metadata ([BEP-0015](https://github.com/backstage/backstage/tree/master/beps/0015-techdocs-zensical-support)). Today's HTML reader is the first registered renderer. The renderer from this BEP is the second.
- Rendering uses a [HAST](https://hast.dev/)-to-React renderer. Modules that need visuals (syntax highlighting, [Mermaid](https://mermaid.js.org/), [KaTeX](https://katex.org/), [PlantUML](https://plantuml.com/), [MDX](https://mdxjs.com/)) ship as installable frontend modules, kept separate from a small text-only core.
- The existing HTML renderer and defaults are unchanged. The client build is opt-in per entity or per site; adopters who never install the module keep today's behavior.
- Client rendering requires a cross-origin-isolated app while the browser artifact is a threads build. That is an adopter opt-in cost paid only when enabling client rendering. See [Cross-origin isolation](#cross-origin-isolation).

Prior work exists for the publishing and rendering model ([#36056](https://github.com/backstage/backstage/pull/36056)); this BEP specifies the target design.

## Motivation

1. **TechDocs is locked out of its own source by the shadow DOM.** Legacy pages still ship inside the shadow-DOM wrapper. The client path removes the wrapper by parsing and rendering from the same source the publisher copies, letting addons reach the document instead of decorating a finished one.
2. **[mkdocs-material](https://squidfunk.github.io/mkdocs-material/) is in its final maintenance period.** Critical bug fixes and security updates run through May 5, 2027 ([#8523](https://github.com/squidfunk/mkdocs-material/issues/8523)); new features go to Zensical. Whatever the generator does next, the reader should render from source it owns.
3. **Addons are weak.** Because addons decorate a final tree rather than plug into parsing, transforms like TOC extraction and search highlighting are fragile. A pipeline with first-class plugin registration fixes this across the reader's features.
4. **In-browser parsing needs a credible engine.** Parsing source in the browser with unified/remark/rehype costs megabytes of JavaScript per docs page. Sätteri already builds in features that unified needs plugins for (directives, [GFM](https://github.github.com/gfm/), math), and [Astro replaced unified with Sätteri as its default Markdown pipeline](https://github.com/withastro/astro/pull/16966) in a major release (June 2026), after [Astro 6.4](https://astro.build/blog/astro-640/) shipped it as an opt-in processor.
5. **Doc source as an artifact has demand outside the reader.** Tools and agents want the raw doc tree for question answering and editing assistance. [#35038](https://github.com/backstage/backstage/issues/35038) proposes storing it for that audience; this BEP produces the same artifact as a side effect of client rendering.

### Goals

- Register a client build as an engine in the backend, selected per entity or per site exactly like the existing engines, with the same `registerGenerator` seam and annotation fallback.
- Register a renderer extension point in the frontend, with the HTML reader registered first and the renderer from this BEP second; no behavior change when the client renderer is off.
- Publish documentation source (`.md`/`.mdx`, assets, navigation, manifest) instead of, or alongside, generated HTML, selected like any other engine.
- Render published source in the browser with Sätteri.
- Offer two explicit trust levels for in-document computation: pure registered expressions callable from MDX, and a trusted full-MDX tier for adopters who accept repository code execution.
- Match the existing reader's feature set: tables, task lists, footnotes, admonitions, collapsible details, tabs, emoji aliases, syntax highlighting, Mermaid, KaTeX, sanitized raw HTML.
- Keep a small text-only built-in core. Syntax highlighting, Mermaid, KaTeX, PlantUML rendering, and MDX ship as installable, lazy-loaded modules through the new frontend system.
- Sanitize with an owned allowlist derived from the legacy [DOMPurify](https://github.com/cure53/DOMPurify) semantics, enforced as the final, non-optional pipeline stage, with a pinned conformance suite against the legacy implementation.
- Document the cross-origin isolation header recipe and migration guidance so adopters can enable client rendering deliberately.
- Define explicit, documented failure behavior: fallback only to a companion HTML build when one exists and `client.strict` is false, otherwise an explicit error. No undocumented degradation paths.
- Ship documentation, a migration guide, and a config reference with the feature.

### Non-Goals

- Removing the HTML renderer or the shadow DOM wrapper. That is a separate, later BEP after adoption.
- Executing doc-authored JavaScript by default. The default path keeps expressions, imports, and exports inert; in-document computation exists only behind the two explicit tiers ([registered-expression registry](#registered-expression-registry), [trusted full-MDX tier](#trusted-full-mdx-tier)), which change nothing for adopters who do not select them.
- Changing search architecture. Search stays computed at publish time into the existing collator format.
- Author CSS or arbitrary HTML styling in client-rendered pages.
- Server-side rendering of source pages.
- Supporting the old frontend system in this BEP.
- Failing silently when the client renderer is selected but unavailable; fallback only when a companion build exists and `client.strict` is false, otherwise an explicit error.

## System Overview

```mermaid
flowchart LR
  subgraph PW[Publish time, Node]
    A[Docs repo] --> B[techdocs-cli / backend]
    B --> C[client build: validate, manifest, search index]
    C --> D[(Publisher storage)]
    B --> E[companion engine e.g. mkdocs or zensical]
    E --> D
  end
  subgraph R[Read time, browser]
    D --> BE[Backstage backend, docs path]
    BE -->|snapshot asset| F[TechDocs reader]
    F -->|raw page via FetchApi| G[Sätteri WASM, lazy]
    G -->|sanitized HAST| H[hast to React renderer]
    B -->|engine field in techdocs_metadata.json| F
  end
```

One pipeline implementation on the client path at publish time and read time; companion engines build HTML when a site wants both. The reader picks a renderer from the published `engine` field. Enabling client rendering requires a cross-origin-isolated app; the HTML path needs none of it.

## Proposal

### Client build as a registered generator

The client build is a registered generator next to MkDocs and Zensical. It is opt-in per entity, selected with the existing annotation, installed as an optional backend module, and fails ordinary validation when a generator cannot produce what was asked:

- `registerGenerator('client', …)` in `plugins/techdocs-node`, wired to a backend module `plugins/techdocs-backend-module-client`, installed with the app.
- Selection: `backstage.io/techdocs-engine: client` on the entity, falling back to `techdocs.generator.defaultEngine`. Unselected sites see no behavior change.
- Publish time: the client build runs for the entity's docs. It collects pages and assets through the same `getSourceLayout` seam the other engines use, expands includes, validates navigation and the manifest, and publishes the client snapshot (see [Client snapshot format](#client-snapshot-format)).
- Companion build: a site can also keep an HTML build; a documented option on the client engine's own config namespace (for example `techdocs.generator.client.alsoBuild: mkdocs`), the same way `techdocs.generator.mkdocs` and `techdocs.generator.zensical` carry their options, builds a companion artifact next to the client snapshot. The reader uses the companion for the HTML view and as a fallback when the client renderer is unavailable.
- Includes (`pymdownx.snippets`, monorepo `!include`) are expanded at publish time for statically resolvable references only. Macros and dynamic includes render inert and are reported as publish-time diagnostics. The supported-syntax matrix ships with implementation and lists which include forms are supported per engine.
- Annotation precedence is inherited from the engine mechanism, and the metadata `engine` field recorded at publish time (BEP-0015) determines which renderer the reader selects.

### Renderer extension point

The frontend grows a renderer extension point in this BEP. Today's HTML reader becomes the first registered renderer with no behavior change; the client renderer described here is the second. This is sequenced before the client renderer is built:

- A renderer is registered by key (`html`, `client`) through a new frontend extension point and selected from the published `engine` field in `techdocs_metadata.json` (`mkdocs`/`zensical` map to `html` by default; `client` maps to the client renderer).
- `techdocs.reader.defaultRenderer: html | client` documents the app-level fallback for sites whose metadata carries an unrecognized engine or no engine field; `html` is always registered and always available.
- `techdocs.reader.client.strict: true` removes the HTML fallback for client-engine sites that cannot accept silent degradation; missing source renders an explicit error. Default: `false`, HTML artifact used when a companion was built.
- The registry lives in `@backstage/plugin-techdocs-react/alpha`; renderers declare a lazy loader and an artifact resolver (HTML document vs client snapshot, resolved from the manifest and `engine` metadata).
- The extension point is the analogue of the backend `registerGenerator` from BEP-0015: one way to plug in a new path, on both sides.
- When a companion HTML build exists, the reader shows a "View as" toggle to switch between the HTML and Markdown renderings.

### Cross-origin isolation

The browser artifact upstream today (`@bruits/satteri-wasm32-wasi`) is a `wasip1-threads` build: shared memory and a worker pool, so a `SharedArrayBuffer` is required. Creating a shared buffer requires the document to be cross-origin isolated. Whether a single-threaded artifact works without one is verified before implementation starts (the isolation precondition in [Release Plan](#release-plan)); the header recipe below is required only while the threads build is the only browser option.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: credentialless

Content-Security-Policy: script-src 'wasm-unsafe-eval'; worker-src 'self' blob:
```

- Only `same-origin` COOP with a `credentialless` or `require-corp` COEP sets the browsing context group to cross-origin isolated and unlocks `SharedArrayBuffer`. `same-origin-allow-popups` is not a substitute; it never yields `crossOriginIsolated: true`.
- `COOP: same-origin` severs `window.opener` for cross-origin popups, so the default OAuth popup sign-in flow breaks on pages served with these headers. Adopters enabling client rendering need redirect-based auth or a popup-agnostic provider flow, or they wait for a threads-free Sätteri build.
- The app's CSP also needs `script-src 'wasm-unsafe-eval'` for WASM instantiation, plus `worker-src 'self' blob:` for the parser worker; cross-origin dynamic plugin remotes also need their origin in `script-src`.
- `credentialless` lets cross-origin assets without CORP headers load (no credentials sent), and is supported in Chromium 96+ and Firefox 119+. Safari does not support it; Safari adopters need `require-corp`, which also requires every cross-origin no-cors asset to carry CORP or CORS, so embeds like Grafana panels without CORP will break.
- The headers apply to the whole top-level document. With `require-corp`, every CORP-less asset breaks: catalog icons and avatars, external fonts, telemetry beacons, cross-origin dynamic plugin remotes, and embeds like Grafana panels; `credentialless` avoids the CORP requirement by sending no credentials cross-origin instead. The migration guide treats `credentialless` as the default and requires an audit of these resource classes.
- Adopters pay this cost only when they enable client rendering; the HTML default is untouched and no headers are required.
- When client rendering is configured, `techdocs-cli serve` and backend startup log a warning stating what the operator must confirm (isolation headers in front of the frontend). The backend cannot detect runtime headers through a reverse proxy; the reader itself detects missing isolation at runtime and shows explicit setup instructions rather than an error page wrapped around a broken parse.
- A threads-free Sätteri build (single-threaded WASM, no `SharedArrayBuffer`) would remove the COOP/COEP requirement entirely. The upstream issue proposing Workers-compatible builds ([bruits/satteri#132](https://github.com/bruits/satteri/issues/132)) is closed; single-threaded artifacts are not on an announced roadmap, so the migration guide must state the OAuth and embed caveats up front. This is the largest adoption risk, and the isolation precondition tests it before implementation starts.

### Modules and addons

The reader splits capabilities into three layers. Modules and addons are ordinary frontend modules, so they can also ship as dynamic frontend plugins through the standard new-frontend-system distribution path; a restart activates a new module, and registration failures surface as startup diagnostics. The conformance suite builds at least one module as a dynamic bundle and re-runs the sanitize corpus against it.

- **Core (built-in):** GFM (tables, task lists, `~~strikethrough~~`), footnotes, admonitions, collapsible details, tabs, emoji aliases, and the sanitize allowlist. Text-only, no heavy dependencies, ships in the base plugin.
- **Modules (installable, opt-in, lazy-loaded):** syntax highlighting ([Expressive Code](https://expressive-code.com/)), [Mermaid](https://mermaid.js.org/), [KaTeX](https://katex.org/), [PlantUML](https://plantuml.com/) rendering, [MDX](https://mdxjs.com/). Modules register through `MarkdownModuleBlueprint` in the new frontend system (see [MarkdownModuleBlueprint](#markdownmoduleblueprint)); each is a parser-agnostic registry declaration plus an optional parser-specific plugin part. If a module is missing, its construct renders as inert content (for example, PlantUML renders as a code block).
- **Addons (app-level customization, trusted code):** `MarkdownAddonBlueprint` (unchanged API: toolbar/settings/navigation/TOC/content slots, link/image/table/code overrides, transforms before sanitization). Addons are trusted application code registered once per app.

Doc-facing custom components resolve through a component registry provided by frontend modules: a doc writing `<MyWidget>` references a registered name; the app decides what that renders. Duplicate names are a configuration error.

### Serving and authorization

The client snapshot is stored in the publisher storage like other TechDocs artifacts and is served to readers through the Backstage backend:

- Snapshot assets are served only through the backend docs path; nothing reads storage directly. When the permissions framework is in use, the decision is the same one the HTML docs routes make today (catalog entity visibility for the target entity); this BEP does not introduce a new permission. If a dedicated docs-read permission is needed, that belongs in follow-up work with the permissions framework.
- Snapshot responses carry `Cache-Control: private` and `etag` for content-addressed assets; the manifest is fetched with the same freshness semantics as the current reader. Shared caches must not hold snapshot bodies.
- Content-length and asset-count limits are enforced at the reader.
- Companion HTML builds must persist both artifact sets. External publishers that only implement HTML keep working unchanged; the compatibility statement and a custom-publisher checklist ship with the docs.
- An entity configured with the client engine whose publisher cannot persist the client artifact fails validation at publish time with an error, and the release guide says so up front.
- Publication is atomic per run: objects upload under content-addressed names, the manifest uploads last, and a publish that fails partway leaves the previous generation active. Concurrent publishers may interleave, so the manifest must reference a self-consistent generation: every object it names either exists or the previous manifest remains valid. Publishers that cannot offer this behavior, including static-site storage without a conditional pointer flip, fail validation in client-engine mode.

Client publishing changes the disclosure model: raw Markdown, comments, front matter, and copied assets become readable by anyone who can read the docs, including content MkDocs strips from the rendered HTML. Adopters must treat the source tree as public to docs readers. The migration guide and the publish command warn accordingly; the client engine is never the default until an adopter opts in. If both this BEP and the raw-source work land, they use one snapshot pipeline, two artifact roots, and one disclosure policy: `<site>/_sources/` for raw files ([#35039](https://github.com/backstage/backstage/pull/35039)) and `<site>/_techdocs/client/` for the client snapshot; the client snapshot always publishes under `_techdocs/client/`, whether or not a companion engine also builds.

### Search

Search stays publish-time. Sätteri in Node extracts headings and text from the snapshot into a client search index with the same schema and packaging as the legacy collator. The legacy index keeps its fixed path (`search/search_index.json`); the client index publishes at `_techdocs/client/search_index.json`. Apps serving client-rendered pages configure the techdocs collator against the client path; companion-rendered HTML and client-rendered pages read from the same index schema, and the reader selects the index that matches the artifact in effect. The two indices may diverge; divergence is reported at publish time. Reader-side search highlighting uses selection-and-offset ranges.

Addon transforms that change searchable text run in both the publisher and the app. Those transforms ship in `@backstage/plugin-techdocs-common`, the one package shared by the publisher and the app, so both sides always run the same code at the same version. The manifest records the package version; the reader warns when a deployed app's version differs from the version that indexed the snapshot. Search-affecting addon transforms that are not expressible in that package have no supported API; portable transforms must be pure `(node) => node` functions without closures over app state. The conformance corpus includes a heading-anchor / deep-link parity check across both artifacts (the same target links reach the same heading in HTML and Markdown rendering) and a verified path through a redirect strategy for already-indexed links.

### Local development

`techdocs-cli serve --engine client` previews client rendering with live reload, without MkDocs or Zensical. Non-default module sets can be developed against the embedded app.

## Design Details

### API Design

All new blueprints and APIs ship `@alpha` and are subject to the promotion rules in [Versioning and stability](#versioning-and-stability).

#### `MarkdownModuleBlueprint`

Modules contribute pipeline plugins and React components. A module is a frontend module that exports one blueprint instance:

```ts
export const mermaidModule = MarkdownModuleBlueprint.make({
  name: 'mermaid',
  params: {
    // Parser-agnostic, always required:
    // names the module exposes to MDX/JSX and markers it emits.
    // Names are global to the app; duplicates are a startup configuration error.
    components: {
      Mermaid: {
        loader: () => import('./MermaidDiagram'),
        // Validates props on this component at the renderer boundary.
        // URL-bearing props (src, href, url, action) are forbidden unless declared here.
        props: z.object({ chart: z.string().max(100_000) }),
      },
    },
    // Code-block languages this module renders. Syntactic sugar over the marker
    // dispatch contract: each entry desugars into a registered component and a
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
    // Parser-specific, optional: Sätteri plugin bundles run in pipeline order.
    // Called per document; the returned plugin objects are fresh and may close over per-page state.
    // Modules that stay parser-agnostic omit this.
    mdastPlugins: () => [mermaidMdast],
    hastPlugins: () => [mermaidHast],
  },
});

// Aggregation API, mirroring the addon side
export const techdocsMarkdownModulesApiRef = createApiRef<{
  getModules(): TechDocsMarkdownModule[];
}>({ id: 'plugin.techdocs.markdown-modules' });

// Module params, collected across installed frontend modules (one per MarkdownModuleBlueprint):
export type TechDocsMarkdownModule = {
  name: string;
  components?: Record<
    string,
    {
      loader: () => Promise<{ default: ComponentType<unknown> }>;
      props: z.ZodTypeAny;
    }
  >;
  codeBlocks?: Array<{ language: string; component: string }>;
  expressions?: Record<
    string,
    {
      fn: (...args: any[]) => string | number | boolean | null;
      params: z.ZodTypeAny; // full argument list; validated at the renderer boundary
      returns: 'string' | 'number' | 'boolean' | 'null';
    }
  >;
  allowedSurface?: string[];
  inertFallback: 'codeblock' | 'text';
  mdastPlugins?: () => MdastPlugin[];
  hastPlugins?: () => HastPlugin[];
};
```

Contract:

- Registration is app-level; duplicates are configuration errors surfaced at frontend startup.
- Module dispatch is the marker contract: the module's hast plugin emits a marker element carrying a JSON-encoded props object (for example `data-module="mermaid"` and `data-props="{...}"`); the renderer decodes it and validates against that component's `props` schema. Unknown or invalid props are dropped with a diagnostic.
- `codeBlocks` is sugar over the marker contract for code-fence constructs; MDX and one-shot directive constructs use the marker path directly.
- Module-declared surfaces merge with core's allowlist. The merged allowlist applies to the whole document, including author-written raw HTML; there is no per-node provenance in v1. A core deny-list no module may widen (script, style, iframe, event handlers, `srcset`, `foreignObject`, `use`, `image`) and a collision check make violations startup configuration errors instead of silent sanitizer races.
- Sanitize passes marker elements and their payload attributes through to renderer dispatch; the renderer renders `inertFallback` when the module is missing or the construct is unsupported.
- URL-bearing props are rejected unless declared for the component. Factories run per document; modules may hold no global state.
- The parser-specific part (`mdastPlugins`/`hastPlugins`) is tied to Sätteri's plugin API; the parser-agnostic registry part (`components`, `codeBlocks`, `allowedSurface`, `inertFallback`) is not. A future swap from Sätteri leaves the parser-agnostic parts working unchanged.

#### `MarkdownAddonBlueprint`

The addon blueprint lands with this BEP under `@backstage/plugin-techdocs-react/alpha`:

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
  defaultComponent: ComponentType;
};
export type TechDocsCodeBlockProps = { code: string; language: string };
```

The `transforms` field carries a portability contract across publish and read time, using the `(node) => node` shape described in [Search](#search).

#### Renderer extension point API

The client renderer and the HTML renderer both register with the same extension point; third parties may register their own:

```ts
export type TechDocsRenderer = {
  /** Engine key from the published metadata, e.g. 'client' or 'html'. */
  engine: string;
  /** Lazy loader for the renderer implementation. */
  loader: () => Promise<{ default: ComponentType<unknown> }>;
};
export const techdocsRenderersApiRef = createApiRef<{
  resolveRenderer(engine?: string): TechDocsRenderer; // throws when nothing is registered
}>({ id: 'plugin.techdocs.renderers' });
```

Selection order at read time: the `engine` field in the metadata (mapping `client` to the client renderer, or another key to its registered renderer), then `techdocs.reader.defaultRenderer`, then the built-in `html` renderer. An app-registered renderer for an unrecognized engine wins over `html`.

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

#### Configuration

```yaml
techdocs:
  generator:
    # Backend concern; selects the generator for sites without per-entity annotation.
    defaultEngine: mkdocs # mkdocs | zensical | client
  reader:
    # Frontend concern; fallback when metadata carries no engine or an unknown one.
    defaultRenderer: html # html | client
    client:
      # Frontend concern; remove the HTML fallback for client-engine sites.
      strict: false
    # Frontend concern; opt the app into serving trusted full-MDX pages.
    # Also requires the backstage.io/techdocs-mdx-trust: trusted annotation per entity.
    trustedMdx:
      enabled: false
  sanitizer:
    # Frontend concern (same placement as the legacy sanitizer config).
    # Ported to the HAST allowlist; the restricted-attribute semantics carry over.
    allowedIframeHosts: []
```

Backend keys are typed in the backend's `config.d.ts`, validated at backend startup, and mirrored in `techdocs-cli generate`/`serve` warnings. Frontend keys are declared in the techdocs frontend plugin's `configSchema` and read by the reader at startup. Both halves are documented in the configuration reference.

#### Snapshot manifest

`_techdocs/client/manifest.json`, `version: 1`:

| Field             | Type                                                   | Notes                                                                                                                                                                                                                                                                                                |
| ----------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version`         | `1` (literal)                                          | Unknown versions are a hard error                                                                                                                                                                                                                                                                    |
| `title`           | `string` (≤ 1024)                                      | Site title                                                                                                                                                                                                                                                                                           |
| `pages[]`         | `{ path, route, title, format, file, trustedBundle? }` | `path` matches the source tree, `route` is the public site route; `format` is `markdown` \| `mdx`; `file` is the content-addressed `_techdocs/client/files/<sha256>.json` payload; `trustedBundle?: { path, sha256 }` is present only for pages opted into the trusted full-MDX tier; ≤ 10,000 pages |
| `assets[]`        | `{ path, file }`                                       | Same content-addressed storage for non-page files; ≤ 10,000 assets                                                                                                                                                                                                                                   |
| `nav[]`           | recursive `{ title, path?, children[] }`               | Depth ≤ 30, nodes ≤ 20,000; entries must reference existing pages                                                                                                                                                                                                                                    |
| `diagnostics[]`   | `string[]` (≤ 2048 chars, ≤ 1,000 entries)             | Publish-time diagnostics surfaced to the reader                                                                                                                                                                                                                                                      |
| `packageVersions` | `Record<string, string>`                               | Publisher `@backstage/plugin-techdocs-common` version, for the reader's drift warning                                                                                                                                                                                                                |

The `engine: 'client'` field in the metadata (BEP-0015) signals that a client snapshot was published; if absent, the client snapshot does not exist. The search index is published as a separate artifact and is not referenced by the manifest.

#### CLI

```bash
techdocs-cli generate --engine <mkdocs|zensical|client>
techdocs-cli serve    --engine <mkdocs|zensical|client> [--source-dir <dir>]
techdocs-cli migrate-config --source-dir <dir>
techdocs-cli migrate-to-client-build [--also-build mkdocs]
```

`generate` exits non-zero with diagnostics on invalid configuration, and likewise on build failures (storage, dependency, or environment errors); a valid configuration does not guarantee a successful build. `serve` exits on rebuild failure only for the client engine; otherwise it serves the last successful build. `migrate-config` writes `techdocs.yaml` from supported MkDocs settings and reports unsupported keys as diagnostics. `migrate-to-client-build` adds the `backstage.io/techdocs-engine: client` annotation to catalog entities (optionally with `techdocs.generator.client.alsoBuild` pointing at the entity's current engine), or prints the equivalent `techdocs.generator.defaultEngine` app-config change for a site-wide default, and reports what the migration detected.

#### Versioning and stability

- The registered-expression registry and the trusted full-MDX tier follow the same `@alpha` policy as blueprints.
- All new blueprints and APIs ship `@alpha`; `@backstage/plugin-techdocs-react` keeps its existing alpha policy.
- Promotion to stable requires: two real module adapters in-tree, the dynamic-bundle conformance job green (a module loaded as a dynamic bundle), and the cross-runtime (app + CLI) conformance corpus green for at least one release cycle.
- Within the alpha series, changes must be additive; breaking changes bump the blueprint `dataRef` id (e.g. from `techdocs.markdown-module` to `techdocs.markdown-module.v2`).
- The manifest schema is versioned independently of the package API; unknown versions always return an error.

### Client snapshot format

The snapshot is a versioned, data-only format:

- `_techdocs/client/manifest.json`, as specified under [Snapshot manifest](#snapshot-manifest). Unknown versions return an error instead of falling back to HTML.
- Pages are published verbatim as JSON envelopes (`{ markdown }`) with content-addressed hashes as filenames; MDX pages publish the same way.
- Assets are wrapped in integrity-checked JSON envelopes rather than binary streams, so direct navigation cannot execute uploaded HTML/SVG; unsupported asset types are dropped with diagnostics.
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
- `techdocs.reader.trustedMdx.enabled: true` opts the app into serving trusted full-MDX pages (see [Trusted full-MDX tier](#trusted-full-mdx-tier)). Default: `false`. Entities also require the `backstage.io/techdocs-mdx-trust: trusted` annotation; either signal alone renders the page through the declarative path with a diagnostic.
- Modules declare the element/attribute surface they emit; the merged allowlist is a union and applies to the whole document, including author-written raw HTML. The declared surface may not widen the core deny-list (script, style, iframe, event handlers, `srcset`, `foreignObject`, `use`, `image`); violations are startup errors. Module declarations that add URL- or event-carrying primitives require maintainer review and conformance attack cases.
- Component output is outside the HAST sanitize boundary (components render after it). Modules that produce raw HTML or SVG (Mermaid, KaTeX, template output) must use hardened defaults (Mermaid `securityLevel: 'strict'`, KaTeX `trust: false`, no remote fetches) and ship their own attack cases in the conformance corpus; the corpus covers both the tree and registered-component output.
- Sanitize always runs last on the HAST tree and cannot be disabled by a module or an addon. The sanitize pass does not inspect rendered components; it passes marker elements through to renderer dispatch.

### MDX module

- `.mdx` pages parse in Sätteri's MDX mode. JSX elements with literal attributes render through components registered via the `MarkdownModuleBlueprint` extension point; anything else stays inert. Extensions are the app's code, added like any other module, and every registration is validated at startup.
- `{expressions}`, `import`, and `export` are parsed but inert: never evaluated, never executed. The single exception is a call to a function registered in a module's `expressions` map, which is interpreted under the rules in [Registered-expression registry](#registered-expression-registry). Pages containing them render their inert form plus a diagnostic with the construct's source line (`docs/index.mdx:12`), rendered as a dimmed, always-visible badge that expands on click; the same text is available in the author-facing preview. At most 20 diagnostics per page; the badge never shows expression source, only the construct kind and line; diagnostic text is plain (no markup).
- No document-supplied component mapping, such as a `mdx.components.js` next to the docs. More components enter only through the registered-component extension point (static or dynamic modules), each with startup-validated `props` schemas. No repository code is loaded, at publish time or in the browser.
- In-document evaluation beyond inert placeholders exists only behind the two explicit tiers: the [registered-expression registry](#registered-expression-registry) (pure app functions, literal arguments, step budget; no change in trust) and the [trusted full-MDX tier](#trusted-full-mdx-tier) (sandboxed iframe executing repository code; explicit double opt-in). Neither is selected by default and both are opt-in per app and per entity.

### Registered-expression registry

Modules may register named, pure functions alongside components, giving docs pages limited in-document computation without widening trust.

- Modules declare an optional `expressions` map in their blueprint params: `{ [name]: { fn, params, returns } }`, where `params` is a Zod schema for the full argument list and `returns` is one of `string`, `number`, `boolean`, `null`. Names follow the same global uniqueness rule as components; collisions are startup errors.
- Expressions in MDX are interpreted, never evaluated as JavaScript. The supported AST subset is literals (string, number, boolean, null, arrays, plain objects), identifiers that resolve to registered names only, call expressions, member access on literals, and `===`, `!==`, `&&`, `||`, `!`, comparisons, `+`, `-`, `*`, `/`, `%`, and template literals whose interpolations are themselves in the subset. Anything else renders inert with a diagnostic.
- Arguments must be literals or literal constructions; expressions have no access to the document, the tree, other expressions' intermediate state, `Date`, randomness, storage, FetchApi, or any host binding. `fn` receives only the literal arguments and returns a JSON primitive. Purity is a module contract: the conformance corpus double-calls every registered expression with identical arguments and fails on non-determinism. The step budget (1,000 evaluated AST nodes per expression) and the literal-only input rule bound blast radius.
- Unknown names, schema violations, budget exhaustion, and thrown errors produce the same diagnostic badge used for inert constructs (max 20 per page, kind and line only, no source); the expression renders inert.
- Only primitives render. Arrays or objects returned by `fn` render inert with a diagnostic; the registry never returns React elements. Components remain the only mechanism for markup, and they remain literal-attribute only.
- The trust model is unchanged from plain modules: the doc chooses argument values, the app chooses the function. Registered expressions do not widen what a doc can reach; they only shorten app code already installed.

### Trusted full-MDX tier

An opt-in tier for adopters who accept repository code executing in every reader's browser. It ships as a separate module and shares none of the core renderer's guarantees.

- Two independent opt-ins are both required: the app config `techdocs.reader.trustedMdx.enabled: true` (default `false`), and the entity annotation `backstage.io/techdocs-mdx-trust: trusted`. One without the other renders the page through the declarative path with a diagnostic; it never partially trusts.
- At publish time the client generator runs esbuild over the opted-in entity's docs: the MDX entry plus relative imports from the docs repo (local components and utilities) become one IIFE bundle per page under `_techdocs/client/trusted/`. Bare or package imports are rejected with publish diagnostics naming the import; bundling failure fails the publish for that entity, explicitly. The bundle hash ships in the manifest as `trustedBundle: { path, sha256 }` per page. A missing or mismatched hash at read time is an explicit error panel; the bundle never loads.
- At read time the host renders a sandboxed iframe: `srcdoc`, `sandbox="allow-scripts"` only (never `allow-same-origin`), and an in-frame Content Security Policy of `default-src 'none'; script-src 'sha256-<bundle hash>'; style-src 'unsafe-inline'; img-src data: https:; font-src data: https:; connect-src 'none'`. The inline-script hash pins exactly the published bundle; `connect-src 'none'` blocks fetch, XHR, beacons, and WebSockets from inside the frame; `img-src https:` still permits outbound image requests carrying no credentials; forms are blocked by the sandbox attribute itself.
- The bridge to the frame is `postMessage` only, and three message types flow host-bound: `resize` (frame height, driven by a `ResizeObserver`) and `error` (runtime failure, shown in a diagnostic panel) plus `navigate` (intercepted links; the host validates the target against the same origin allowlist as the HTML reader). Every message is validated per type and unknown types are dropped. Nothing flows host-to-frame after the `srcdoc` is built; props are baked in at build time.
- The host draws a persistent badge on the frame, `Docs from <owner>/<repo>@<short-sha>`, which doc code cannot remove or obscure; the frame is focus-ring-styled by the host. `allowfullscreen` and `allow-modals` are never set.
- Risk record, accepted by adopters of this tier:
  - A merged or pushed docs PR is instant arbitrary JavaScript execution inside every reader's browser. Your repository review workflow is the only gate.
  - No resource limits exist. An infinite loop or memory bomb freezes the frame; nothing in the browser can preempt it, and process isolation for the opaque origin is best-effort, not guaranteed. The blast radius is one framed doc page and the tab's responsiveness.
  - Egress is contained only by the in-frame CSP. `connect-src 'none'` closes the high-bandwidth channels; `img-src https:` still allows blind outbound probes; DNS and timing side channels remain.
  - The frame can paint convincing Backstage UI inside its bounds (fake sign-in, fake dialogs). The host badge reduces this risk but does not remove it. Keeping trusted pages non-full-bleed is the adopter's lever.
  - The frame loses startup diagnostics, per-component props schemas, shared theming (variables are copied into the `srcdoc`), reliable screen-reader behavior, and focus continuity across the frame boundary. Errors surface at runtime through the bridge.
  - The docs repository's full dependency tree enters the bundle at publish time. Publish-time audit of that tree is out of scope for this BEP.
- This tier is not the default, does not affect declarative rendering for entities that do not opt in, and does not relax the sanitize contract (which does not apply inside the frame). Its conformance corpus asserts the sandbox attributes, CSP contents, and bridge validation rather than rendered output.
- Status: `@alpha`. Adoption data decides whether it stabilizes or is removed.

### Failure matrix

Failure modes for a site annotated `engine: client`:

| Condition                                                        | HTML renderer available                                                       | HTML renderer unavailable                                                |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Engine `mkdocs`/`zensical`/unknown, `defaultRenderer` unset      | HTML                                                                          | Error                                                                    |
| Engine `client`, client snapshot exists                          | Client renderer or companion HTML view                                        | Client renderer or explicit error (`client.strict: true` in either case) |
| Engine `client`, snapshot missing/malformed                      | HTML from companion build (if built)                                          | Explicit error                                                           |
| Engine `client`, authorization failure                           | HTML shell unchanged behavior                                                 | HTML shell unchanged behavior                                            |
| Engine `client`, Sätteri fails to load or isolation missing      | Client renderer shows setup instructions; fallback to companion HTML if built | Client renderer shows setup instructions                                 |
| Reader app too old for the snapshot format                       | Client renderer falls back to companion HTML if built                         | Explicit error                                                           |
| Engine `client`, trusted-tier page, bundle missing/hash mismatch | Explicit error panel for the page; diagnostics; other pages unaffected        | Explicit error panel for the page                                        |

The default (`html` renderer with an HTML engine) never requests client artifacts. A client-engine site with no companion HTML build and `client.strict: true` treats every failure as an explicit error panel; nothing silently degrades. Concurrent publishers interleave safely under the generation-consistency rules in [Serving and authorization](#serving-and-authorization). Companion HTML builds are configured with `techdocs.generator.client.alsoBuild: mkdocs` on the client engine.

### Reader behavior

- Errors and progress render with `ResponseErrorPanel` and `Progress`; strings ship with reader theming (CSS variables, no shadow DOM on source pages).
- Analytics: page render, "View as" toggle, and source or module load failure emit analytics events.
- Accessibility: the "View as" toggle is keyboard reachable, the focused artifact is announced to screen readers, render errors are announced to screen readers, and focus returns to the toggle after switching artifacts.
- Empty state: when `index.md` is missing, the reader generates a navigation landing page.
- Strings: reader chrome ships in English in v1; extraction follows the existing Backstage message-format conventions when they land for the new frontend system.
- Pages served through the [trusted full-MDX tier](#trusted-full-mdx-tier) render inside a host-badged sandboxed iframe (`Docs from <owner>/<repo>@<short-sha>`); the badge is drawn by the host and cannot be removed or obscured by doc code.

## Limitations and Open Questions

- **Browser support.** Client rendering requires a cross-origin-isolated document. `credentialless` is available in Chromium 96+ and Firefox 119+; Safari requires `require-corp`. The reader detects missing isolation at runtime and shows explicit setup instructions; older engines keep the HTML renderer via config. A threads-free build would remove even this, and no such artifact is on the upstream roadmap.
- **Sätteri maturity.** 0.11.x, breaking changes on minor bumps. This BEP pins the exact then-current release at implementation time (the exact version will be pinned when the alpha branches), upgrades via deliberate dependency PRs, and pre-agrees the rollback: if the capture precondition fails, the design pivots to running Sätteri at publish time feeding the tree to the same HAST-to-React reader (see Alternative A) without changing the reader contract or the release story.
- **Feature parity is a claim until measured.** The alpha ships parity on a corpus of real documentation sites (including accessibility, links, assets, and visual diffs) before any default change; divergences are documented as deliberate incompatibilities or fixed.
- **Search index parity.** Client-only adopters get one index; companion adopters read from the same index in effect. Collator behavior on the client index needs a validation note per engine.
- **Source disclosure.** Enabling the client engine for an entity makes raw Markdown, comments, front matter, and copied assets readable by anyone who can read the docs, including `<!-- TODO -->`-style comments MkDocs strips from HTML output. Entities that cannot expose their source must stay on an HTML engine.
- **Source collection across generators.** Source collection is a named seam (the publisher's artifact inputs) shared by all engines; the supported-syntax × generator capability matrix and navigation behavior per engine ship with implementation, driven by the generator effort already tracked separately.

## Release Plan

Rollout follows the Backstage version policy: nothing ships broken, APIs graduate from `@alpha` to stable after they prove themselves, and no stable surface is removed without a deprecation window. The HTML path is the stable contract until a future, separate BEP removes it; the client path is additive and opt-in throughout. If the alpha reveals design-level problems, iteration stays behind the new engine choice rather than changing defaults.

Once this BEP merges, work starts with five verification steps:

- **Isolation precondition.** Load `satteri` in a non-isolated page and record the exact failure mode of the browser artifact (parse error, buffer constructor error, missing worker, etc.). Confirm on the pinned release that the browser output requires `crossOriginIsolated: true`, or identify an artifact that does not. The migration guide and the cost model in this BEP are rewritten based on the result; if a threads-free artifact exists or is published, the COOP/COEP recipe is deleted.
- **HAST capture spike.** Prove a supported path from Sätteri's plugin-capable entry points to a serialized transformed, sanitized HAST tree on the pinned release, including MDX. If no supported path exists, obtain the upstream interface or pivot to Alternative A. Kill criterion: no working capture in 2 weeks.
- **Isolation feasibility spike.** Enable COOP/COEP on an adopter-like app end to end (Safari included explicitly): OAuth popup sign-in, embedded iframes (Grafana/YouTube), CORP-less assets, Firefox and Safari header requirements, CSP with `wasm-unsafe-eval`. Kill criterion: sign-in cannot be mitigated by redirect-based auth and no acceptable workaround exists; if hit, pick Alternative B (unified JS in the reader) instead of continuing with the browser build.
- **Packaging verification.** Verify `@bruits/satteri-wasm32-wasi` loads in the reader bundle with the app's CSP and asset pipeline; document artifact provenance and the exact `supportedArchitectures`/install steps for adopters building their own bundles.
- **Baseline benchmark.** Shared corpus, three pipelines (unified, Sätteri publish-time, Sätteri browser): parse+render latency (cold WASM fetch/compile and warm parse reported separately), bundle transfer, search parity, on a published hardware profile and workload definition so results are reproducible. Publish numbers in this BEP before the alpha work begins.

Once the verification work passes, the pipeline lands in the backend as a registered `client` generator, in the frontend as the second registered renderer (the HTML reader registered first, with no behavior change), and behind the new engine choice with defaults unchanged. Docs ship under `docs/features/techdocs/`. Adopter feedback gets published together with measured parity, isolation, and failure-mode results, and this spec adjusts from evidence. The alpha exits when the conformance suite is green, rebuild loops are absent with MkDocs and Zensical fixtures, parse+render is measured below 50 ms p50 with non-docs paths unaffected (under 5 MB additional transfer), one external adopter has run on the client engine, and no sanitizer divergences remain outstanding.

After the alpha proves out, the client engine becomes the recommended generator for new TechDocs sites. The HTML renderer stays available and documented; removing it is a separate BEP after the flip plus a deprecation window.

## Dependencies

- **BEP-0015 (TechDocs Zensical Support):** The client generator depends on the machinery introduced there: `registerGenerator`, the `backstage.io/techdocs-engine` annotation, and the `engine` field in the published metadata. This BEP does not re-specify any of it.
- **esbuild:** used at publish time by the [trusted full-MDX tier](#trusted-full-mdx-tier) to bundle opted-in pages into one IIFE per page. It is a build-time dependency of the client generator plugin, so adopters who do not opt in pull nothing new at read time.
- **Sätteri:** (`satteri`, `@bruits/satteri-wasm32-wasi`, `satteri-expressive-code`; exact versions pinned when the alpha branches). MIT, pre-1.0. Node publish path uses the WASI build, not native binaries, to avoid a per-arch artifact matrix in adopter production images and CI. Native bindings may replace WASI in Node later behind the same interface. Because the browser package declares `cpu: ["wasm32"]`, adopters must install with `supportedArchitectures`:

  ```yaml
  # .yarnrc.yml
  supportedArchitectures:
    cpu: [current, wasm32]
  ```

  For npm: `npm install --cpu=wasm32 --os=linux` style flags, or an equivalent `overrides` entry. The alpha documentation verifies the exact bundler handling for the `.wasm` asset and any `node:` aliasing the napi-rs runtime needs.

- **Sätteri plugin API volatility:** Modules import Sätteri plugin types, and Sätteri is pre-1.0. The blast radius is contained by the pinned dependency and the blueprint `dataRef` versioning policy; modules that need stability pin and declare their tested Sätteri range, and the blueprint test suite re-runs against supported ranges when Sätteri bumps. Hiding Sätteri types behind a capability-registry API is an open question for after v1.
- **`MarkdownAddonBlueprint`:** exists today only off prior work (a released `@alpha` on the PoC branch, not on master); this BEP specifies its stability bar for when it reaches master: promoted to stable once the module/addon split lands. Modules ship as `MarkdownModuleBlueprint` at `@alpha`.
- **New frontend system:** this BEP requires the new frontend system; the old frontend system is out of scope.

## References

- [#33990](https://github.com/backstage/backstage/issues/33990): the Zensical RFC where the client-side rendering direction was first listed.
- [#35322 discussion comment](https://github.com/backstage/backstage/pull/35322#discussion_r4206195753): the discussion that surfaced these tradeoffs.
- [#36056](https://github.com/backstage/backstage/pull/36056): the prior-work client-rendering PoC (publishing model and reader shape).
- [#35038](https://github.com/backstage/backstage/issues/35038) (RFC) and [#35039](https://github.com/backstage/backstage/pull/35039) (PR): raw source storage for agents and tools; relevant to artifact naming and disclosure rules shared with this BEP.

## Alternatives

### A. Publish-time transform, browser renders a pre-built tree

Sätteri runs at publish time in Node; the snapshot ships the transformed tree; the browser maps tree to React. The browser needs no WASM and no cross-origin isolation, and the security story is simpler. It is measured on the same corpus in the baseline benchmark.

We rejected this as the target because it duplicates the tree format as a new contract, keeps a publish-time bottleneck, and forfeits on-demand transforms. It is the pre-agreed rollback if the verification fails, and the benchmark baseline.

### B. Shared unified/remark/rehype pipeline everywhere

One parser and one plugin ecosystem on both sides, nothing new to maintain. The PoC already proved this shape for the browser path.

We did not choose this because it ships megabytes of JS into docs pages, parses more slowly than WASM, and keeps two implementations on the same codebase path with drift risk. It is the control in the baseline benchmark and remains a supported implementation behind the same snapshot contract if Sätteri disappoints.

### C. Client build with app-level cross-origin isolation (chosen)

The client build is a registered generator and Sätteri runs in the main document. Cost: adopters who enable client rendering must serve `COOP: same-origin` plus `COEP: credentialless` (Chromium 96+, Firefox 119+) or `require-corp` (Safari and strictest stance), and add `script-src 'wasm-unsafe-eval'` to the CSP. Because `same-origin` COOP severs `window.opener`, adopters using OAuth popup sign-in need redirect-based auth, a popup-agnostic provider flow, or a threads-free Sätteri build. See [Cross-origin isolation](#cross-origin-isolation).

### D. Dedicated isolated route or iframe

Rejected on spec grounds: a document embedded in a non-isolated top-level document cannot be cross-origin isolated, `Cross-Origin-Opener-Policy` has no effect on `<iframe>` responses, and the isolation chain is top-level only. Chrome's [Document Isolation Policy](https://developer.chrome.com/blog/document-isolation-policy) may permit opt-in per-frame isolation on supporting browsers, which may make this alternative viable after v1.

### E. Silent fallback to the HTML renderer when client rendering is unavailable

Drop the error paths; render HTML silently when the client snapshot is missing or the app is not isolated.

We rejected this because it hides misconfiguration from adopters and turns deployment drift into invisible behavior changes. Failures are explicit, documented, and selectable: `client.strict: true` converts every unavailability into an error panel instead of a degraded view.

### F. Arbitrary doc-authored MDX execution (sandboxed iframe)

Run doc MDX with full component and expression support inside a sandboxed iframe (`sandbox="allow-scripts"` without `allow-same-origin`, its own CSP).

Rejected as the default, adopted as an opt-in tier. Making arbitrary-JS MDX the default would shift the trust decision from the build host to every reader's browser for every adopter, which is strictly worse than the status quo. Rejected as a silent relaxation for the same reason. Accepted as a separate, double opt-in tier with its risk record documented: see [Trusted full-MDX tier](#trusted-full-mdx-tier). The tradeoff is deliberately explicit: adopters above a documentation expressiveness threshold trade startup diagnostics, per-component props schemas, and costless theming for full MDX, behind two independent switches that both have to be flipped.

### G. Do nothing

Keep generated HTML and the shadow DOM wrapper as the only path.

Viable short term, with growing costs: the reader stays locked out of the document model, addons keep decorating a final tree, and the generator ecosystem keeps moving away from MkDocs Material underneath us.

## Future Work

- **Trusted-tier hardening**: runtime error reporting with per-page error budgets (fall back to the declarative path after N consecutive reader-side failures), and a stabilize-or-remove review of [trusted full-MDX](#trusted-full-mdx-tier) after one release cycle.
- **Exposing raw source URLs** for agents and tooling: tracked in [#35038](https://github.com/backstage/backstage/issues/35038) (RFC) and [#35039](https://github.com/backstage/backstage/pull/35039) (PR); the artifact from this BEP is a superset of what they need.
- **Default engine switch for TechDocs** (`techdocs.generator.defaultEngine: client`) once the release criteria hold; separate BEP.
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
    // the parser-agnostic part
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
    // the parser-specific part: Sätteri plugins
    mdastPlugins: () => [mermaidMdast], // tags mermaid code nodes
    hastPlugins: () => [mermaidHast], // emits <div data-module="mermaid" data-props='{"chart":"..."}'>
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

### A registered expression

Doc authors sometimes need a computed value, such as a heading-to-URL slug or a formatted ratio. The registry lets the app expose that as a pure function the doc can call; the doc passes literal arguments:

```tsx
// Inside the adopter's frontend module
MarkdownModuleBlueprint.make({
  name: 'docs-metrics',
  params: {
    // Doc authors write {formatRatio(covered, total)} in an MDX page.
    expressions: {
      formatRatio: {
        fn: (covered: number, total: number) =>
          total === 0 ? 'n/a' : `${Math.round((covered / total) * 100)}%`,
        params: z.tuple([
          z.number().int().nonnegative(),
          z.number().int().nonnegative(),
        ]),
        returns: 'string',
      },
    },
    allowedSurface: [],
    inertFallback: 'text',
  },
});
```

```mdx
{/* In docs/index.mdx: literal arguments only, interpreted under the registry rules */}

Coverage: {formatRatio(42, 50)}
```

What the author can and cannot do:

- Can: call registered names with literal arguments (string, number, boolean, null, arrays, plain objects of literals) and compose them with the supported operator subset and template literals.
- Cannot: reference anything else, pass functions, reach the document or the host, or return non-primitive values. Unknown names, bad arguments, budget exhaustion, and thrown errors render inert with a diagnostic badge.
- The expression runs app code at read time with literal-only input. Purity is the module contract; the conformance corpus double-calls every registered expression with identical arguments and fails on non-determinism.
