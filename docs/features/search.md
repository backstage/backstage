> For the complete documentation index, see [llms.txt](/llms.txt)

# Search Documentation

> Backstage Search lets you find the right information you are looking for in the Backstage ecosystem.

# Backstage Search

## What is it?

[Backstage Search](https://backstage.io/docs/references/glossary.md#search) lets you find the right information you are looking for in the Backstage ecosystem.

## Features

- A search that lets you bring your own [search engine](https://backstage.io/docs/references/glossary.md#search-engine-backstage-search).
- A search that lets you extend it by creating [collators](https://backstage.io/docs/references/glossary.md#collator-search-plugin) for easily indexing content from [plugins](https://backstage.io/docs/references/glossary.md#plugin) and other sources.
- A search that lets you create composable search page experiences.
- A search that lets you customize the look and feel of each search result.

See the more detailed [architecture](https://backstage.io/docs/features/search/architecture.md) and [tech stack](https://backstage.io/docs/features/search/architecture.md#tech-stack).

## Project roadmap

No current plans. Check [Backstage issues labeled `search`](https://github.com/backstage/backstage/issues?q=is%3Aopen+is%3Aissue+label%3Asearch)
for community-led ideas and initiatives.

## Supported

The following sections show the plugins and search engines currently supported by Backstage Search.

### Plugins integrated with Backstage Search

| Plugin                                                                                                                                                                        | Support Status |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| [Software Catalog](https://backstage.io/docs/references/glossary.md#software-catalog)                                                                                                             | ✅             |
| [TechDocs](https://backstage.io/docs/features/search/how-to-guides.md#how-to-customize-fields-in-the-software-catalog-or-techdocs-index)                                                                              | ✅             |
| [Stack Overflow](https://github.com/backstage/backstage/blob/master/plugins/search-backend-module-stack-overflow-collator/README.md#index-stack-overflow-questions-to-search) | ✅             |

### Search engines

See [Backstage Search Architecture](https://backstage.io/docs/features/search/architecture.md) to get an overview of how
the search engines are used.

| Search Engines                                                               | Support Status |
| ---------------------------------------------------------------------------- | -------------- |
| [Elasticsearch/OpenSearch](https://backstage.io/docs/features/search/search-engines.md#elasticsearch-and-opensearch) | ✅             |
| [Lunr](https://backstage.io/docs/features/search/search-engines.md#lunr)                                             | ✅             |
| [Postgres](https://backstage.io/docs/features/search/search-engines.md#postgres)                                     | Community ✅   |

[Reach out to us](#get-involved) if you want to chat about support for more plugin integrations and
search engines.

## Get involved

For any questions, feedback, or to help move search forward, reach out to us in
the **#search** channel of our
[Discord chatroom](https://github.com/backstage/backstage#community).
