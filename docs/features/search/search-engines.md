---
id: search-engines
title: Search Engines
description: Choosing and configuring your search engine for Backstage
---

Backstage supports 4 search engines by default. Choose the one that fits your
deployment:

- [Lunr](./engines/lunr.md) is the built-in in-memory engine. It needs no
  additional setup and is intended for local development.
- [Postgres](./engines/postgres.md) stores the search index in your existing
  Postgres database.
- [Elasticsearch](./engines/elasticsearch.md) connects to an Elasticsearch
  cluster.
- [OpenSearch](./engines/opensearch.md) connects to a self-hosted OpenSearch
  cluster or Amazon OpenSearch Service.
