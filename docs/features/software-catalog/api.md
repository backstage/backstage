---
id: software-catalog-api
title: API
description: The Software Catalog API
---

The software catalog backend has a JSON based REST API, which can be leveraged
by external systems. This page describes its shape and features. The OpenAPI spec
for this API can be found [here](https://github.com/backstage/backstage/blob/master/plugins/catalog-backend/src/schema/openapi.yaml).
A UI visualizing the OpenAPI endpoints including the ability to try them out in the browser can be found [here](https://www.postman.com/backstage-io/workspace/catalog-api/overview).

## Overview

The API surface consists of a few distinct groups of functionality. Each has a
dedicated section below.

> **Note:** This page only describes some of the most commonly used parts of the
> API, and is a work in progress.

All of the URL paths in this article are assumed to be on top of some base URL
pointing at your catalog installation. For example, if the path given in a
section below is `/entities`, and the catalog is located at
`http://localhost:7007/api/catalog` during local development, the full URL would
be `http://localhost:7007/api/catalog/entities`. The actual URL may vary from
one organization to the other, especially in production, but is commonly your
`backend.baseUrl` in your app config, plus `/api/catalog` at the end.

Some or all of the endpoints may accept or require an `Authorization` header
with a `Bearer` token, which should then be the Backstage token returned by the
[`identity API`](https://backstage.io/api/stable/variables/_backstage_core-plugin-api.index.identityApiRef.html).

## Entities

These are the endpoints that deal with reading of entities directly. What it
exposes are final entities - i.e. the output of all processing and the stitching
process, not the raw originally ingested entity data. See
[The Life of an Entity](./life-of-an-entity.md) for more details about this process and
distinction.

### Relation response format

Catalog API responses represent relation targets using the `targetRef` field.
The deprecated `target` object and the `catalog.enableRelationsCompatibility`
setting have been removed. If an external catalog API consumer reads
`relation.target`, update it to use `relation.targetRef` instead. The
`targetRef` value is a full [entity reference](references.md).

The `relations` array of an entity is sorted by relation `type` and then by
`targetRef`, comparing strings by their UTF-16 code units. This order does not
depend on the database or its collation, so for example uppercase letters sort
before lowercase ones. Clients should not rely on any other ordering.

### `GET /entities/by-query`

Query entities. Supports the following query parameters, described in the section below:

- [`filter`](#filtering), for selecting only a subset of all entities
- [`fields`](#field-selection), for selecting only parts of the full data
  structure of each entity
- `limit` for limiting the number of entities returned (20 is the default)
- [`orderField`](#ordering), for deciding the order of the entities
- [`fullTextFilter`](#full-text-filtering), for filtering the entities by text
- [`cursor`](#pagination), for retrieving the next or previous batch of entities

The return type is JSON, on the following form

```json
{
  "items": [{ "kind": "Component", "metadata": { "name": "foo" } }],
  "totalItems": 4,
  "pageInfo": {
    "nextCursor": "a-cursor",
    "prevCursor": "another-cursor"
  }
}
```

#### Filtering

You can pass in one or more filter sets that get matched against each entity.
Each filter set is a number of conditions that all have to match for the
condition to be true (conditions effectively have an AND between them). At least
one filter set has to be true for the entity to be part of the result set
(filter sets effectively have an OR between them).

Example:

```text
/entities/by-query?filter=kind=user,metadata.namespace=default&filter=kind=group,spec.type

  Return entities that match

    Filter set 1:
      Condition 1: kind = user
                   AND
      Condition 2: metadata.namespace = default

    OR

    Filter set 2:
      Condition 1: kind = group
                   AND
      Condition 2: spec.type exists
```

Each condition is either on the form `<key>`, or on the form `<key>=<value>`.
The first form asserts on the existence of a certain key (with any value), and
the second asserts that the key exists and has a certain value. All checks are
always case _insensitive_.

In all cases, the key is a simplified JSON path in a given piece of entity data.
Each part of the path is a key of an object, and the traversal also descends
through arrays. There are two special forms:

- Array items that are simple value types (such as strings) match on a key-value
  pair where the key is the item as a string, and the value is the string `true`
- Relations can be matched on a `relations.<type>=<targetRef>` form

Let's look at a simplified example to illustrate the concept:

```json
{
  "a": {
    "b": ["c", { "d": 1 }],
    "e": 7
  }
}
```

This would match any one of the following conditions:

- `a`
- `a.b`
- `a.b.c`
- `a.b.c=true`
- `a.b.d`
- `a.b.d=1`
- `a.e`
- `a.e=7`

Some more real world usable examples:

- Return all orphaned entities:

  `/entities/by-query?filter=metadata.annotations.backstage.io/orphan=true`

- Return all users and groups:

  `/entities/by-query?filter=kind=user&filter=kind=group`

- Return all service components:

  `/entities/by-query?filter=kind=component,spec.type=service`

- Return all entities with the `java` tag:

  `/entities/by-query?filter=metadata.tags.java`

- Return all users who are members of the `ops` group (note that the full
  [reference](references.md) of the group is used):

  `/entities/by-query?filter=kind=user,relations.memberof=group:default/ops`

#### Full text filtering

You can perform a text search across entity fields using the `fullTextFilterTerm`
query parameter. This performs a case-insensitive substring match against the
values in the entity YAML fields. The search treats `_` and `%` as literal
characters. For example, `payments_api` matches `payments_api_v2` but does
not match `payments-api`.

By default, when no `fullTextFilterFields` parameter is specified, the search
runs against the current sort field (from `orderField`), or `metadata.uid` if
no sort field is set. This means that without specifying fields explicitly, the
search may not match against the fields you expect.

To control which fields are searched, pass the `fullTextFilterFields` query
parameter as a comma-separated list of entity field paths.

Query parameters:

- `fullTextFilterTerm` - The text to search for (case insensitive, substring match)
- `fullTextFilterFields` - A comma-separated list of entity field paths to
  search against (e.g. `metadata.name,metadata.title`)

Example:

```text
/entities/by-query?fullTextFilterTerm=my-service&fullTextFilterFields=metadata.name,metadata.title

  Return entities whose metadata.name OR metadata.title contains "my-service"
```

Some more real world usable examples:

- Search for components by name:

  `/entities/by-query?filter=kind=component&fullTextFilterTerm=payment&fullTextFilterFields=metadata.name`

- Search across both name and title:

  `/entities/by-query?filter=kind=system&fullTextFilterTerm=platform&fullTextFilterFields=metadata.name,metadata.title`

- Combine with other filters (e.g. owned by a specific group):

  `/entities/by-query?filter=kind=component,relations.ownedBy=group:default/my-team&fullTextFilterTerm=api&fullTextFilterFields=metadata.name`

:::note

Full text filtering is mutually exclusive with cursor-based pagination. When a
`cursor` is provided, `fullTextFilterTerm` and `fullTextFilterFields` are
ignored — the cursor already encodes the original filter parameters from the
initial request.

:::

#### Field selection

By default the full entities are returned, but you can pass in a `fields` query
parameter which selects what parts of the entity data to retain. This makes the
response smaller and faster to transfer, and may allow the catalog to perform
more efficient queries.

The query parameter value is a comma separated list of simplified JSON paths
like above. Each path corresponds to the key of either a value, or of a subtree
root that you want to keep in the output. The rest is pruned away. For example,
specifying `?fields=metadata.name,metadata.annotations,spec` retains only the
`name` and `annotations` fields of the `metadata` of each entity (it'll be an
object with at most two keys), keeps the entire `spec` unchanged, and cuts out
all other roots such as `relations`.

Some more real world usable examples:

- Return only enough data to form the full ref of each entity:

  `/entities/by-query?fields=kind,metadata.namespace,metadata.name`

#### Ordering

By default the entities are returned ordered by their internal `uid`. You can
customize the `orderField` query parameters to affect that ordering.

For example, to return entities by their name:

`/entities/by-query?orderField=metadata.name,asc`

Each parameter can be followed by `asc` for ascending lexicographical order or
`desc` for descending (reverse) lexicographical order.

> **Note:** Although `orderField` can be supplied multiple times, the
> `/entities/by-query` endpoint currently applies only the **first** one; any
> additional `orderField` values are ignored (the backend logs a warning).
> Multi-field ordering is tracked in
> [backstage#17560](https://github.com/backstage/backstage/issues/17560). If you
> need multi-field ordering today, use the legacy `GET /entities` endpoint, which
> honors multiple `order` parameters.

#### Pagination

You may pass the `cursor` query parameters to perform cursor based pagination
through the set of entities. The value of `cursor` will be returned in the response, under the `pageInfo` property:

```json
  "pageInfo": {
    "nextCursor": "a-cursor",
    "prevCursor": "another-cursor"
  }
```

If `nextCursor` exists, it can be used to retrieve the next batch of entities. Following the same approach,
if `prevCursor` exists, it can be used to retrieve the previous batch of entities.

- [`filter`](#filtering), for selecting only a subset of all entities
- [`fields`](#field-selection), for selecting only parts of the full data
  structure of each entity
- `limit` for limiting the number of entities returned (20 is the default)
- [`orderField`](#ordering), for deciding the order of the entities
- `fullTextFilter`
  **NOTE**: [`filter`, `orderField`, `fullTextFilter`] and `cursor` are mutually exclusive. This means that,
  it isn't possible to change any of [`filter`, `orderField`, `fullTextFilter`] when passing `cursor` as query parameters,
  as changing any of these properties will affect pagination. If any of `filter`, `orderField`, `fullTextFilter` is specified together with `cursor`, only the latter is taken into consideration.

### `POST /entities/by-query`

This supports the same features as the `GET` variant, but in a `POST` body to
not have to abide by URL length limits. Additionally, it supports advanced, more
expressive querying format - see below. The response format is identical.

#### Querying by filter predicate

You can pass in a filter predicate to select a subset of entities in the
catalog. They are comprised of an optional logical expression tree (using
`$all`, `$any`, `$not`), ending in filter sets that can have custom matchers
(e.g. `$exists`, `$in`, `$hasPrefix`, `$contains`).

This is an example of what such a filter predicate expression might look like:

```js
{
  "query": {
    "$all": [
      {
        "kind": "Component",
        "spec.type": { "$in": ["service", "website"] }
      },
      {
        "$not": {
          "metadata.annotations.backstage.io/orphan": "true"
        }
      }
    ]
  }
}
```

A filter set is an object whose keys are dot separated paths into an object, and
the values are either primitives (string, number, or boolean) or custom matchers
as per below. An example of a simple such filter set is:

```js
// All of the following must be true for a given entity (there's an
// implicit AND between them)
{
  // The kind field is matched against a literal, case insensitively
  "kind": "Component",
  // The type field inside the spec is matched using a custom matcher, see below
  "spec.type": { "$in": ["service", "website"] }
}
```

The root of the query is always an object, whether there is a logic expression
tree or not. Nodes with a single key that starts with a `$` sign have special
meaning.

- `$not`: Logical negation.

  Its value must be a single expression. Example:

  ```js
  // Matches entities that do NOT have kind Component
  {
    "$not": {
      "kind": "Component",
    }
  }
  ```

  Note that `$not` cannot be used in a right hand side value matcher.

  ```js
  // ❌ WRONG
  { "kind": { "$not": "Component" } }
  // ✅ CORRECT
  { "$not": { "kind": "Component" } }
  ```

- `$all`: Require that all given expressions match each entity.

  Its value must be an array of expressions. Example:

  ```js
  // Matches entities that BOTH have kind Component and type website
  {
    "$all": [
      { "kind": "Component" },
      { "spec.type": "website" }
    ]
  }
  ```

  An empty array always matches every entity.

- `$any`: Require that at least one of a set of expressions match a given entity.

  Its value must be an array of expressions. Example:

  ```js
  // Matches entities that EITHER have kind Component or type website
  {
    "$any": [
      { "kind": "Component" },
      { "spec.type": "website" }
    ]
  }
  ```

  An empty array never matches anything.

- `$exists`: Assert on the existence of fields.

  Its value is either `true`, meaning that the field must exist on the entity
  (no matter what its value), or `false`, meaning that it must not exist.
  Example:

  ```js
  // Matches entities that DO NOT have that annotation, ignoring what the
  // value might be
  {
    "metadata.annotations.backstage.io/orphan": {
      "$exists": false
    },
  }
  ```

- `$in`: Assert that a field has any of a set of primitive values.

  Its value must be an array of string, number, and/or boolean values. Example:

  ```js
  // Matches entities whose type is EITHER service or website
  {
    "spec.type": {
      "$in": ["service", "website"]
    }
  }
  ```

  The matching is case insensitive. An empty array never matches anything.

- `$hasPrefix`: Assert that a field is a string that starts with a certain prefix text.

  Its value is a string. Example:

  ```js
  // Matches entities whose project slug annotation starts with "backstage/"
  {
    "metadata.annotations.github.com/project-slug": {
      "$hasPrefix": "backstage/"
    }
  }
  ```

  The matching is case insensitive, and captures both exact matches and strings
  that start with the given prefix.

- `$contains`: Assert that an array contains an element that matches the given expression.

  There is only limited support for this matcher. One use case is for relations:

  ```js
  {
    // Specifically type and (optionally) targetRef supported, and only
    // with equality or "$in" for the targetRef
    "relations": {
      "$contains": {
        "type": "ownedBy",
        "targetRef": {
          "$in": ["user:default/foo", "group:default/bar"]
        }
      }
    }
  }
  ```

  The other use case is for arrays where you match with a primitive value, such
  as tags. Example:

  ```js
  {
    // Works for array fields whose items are primitive values
    // (typically strings, but numbers and booleans are also supported)
    "metadata.tags": {
      "$contains": "java"
    }
  }
  ```

### `GET /entities`

Lists entities.

:::note

This endpoint is deprecated in favor of `GET /entities/by-query`, which provides a more efficient implementation and cursor based pagination.

:::

The endpoint supports the following query parameters, described in sections
below:

- [`filter`](#filtering), for selecting only a subset of all entities
- [`fields`](#field-selection), for selecting only parts of the full data
  structure of each entity
- [`offset`, `limit`, and `after`](#pagination) for pagination

The return type is JSON, as an array of [`Entity`](descriptor-format.md).

#### Filtering

You can pass in one or more filter sets that get matched against each entity.
Each filter set is a number of conditions that all have to match for the
condition to be true (conditions effectively have an AND between them). At least
one filter set has to be true for the entity to be part of the result set
(filter sets effectively have an OR between them).

Example:

```text
/entities?filter=kind=user,metadata.namespace=default&filter=kind=group,spec.type

  Return entities that match

    Filter set 1:
      Condition 1: kind = user
                   AND
      Condition 2: metadata.namespace = default

    OR

    Filter set 2:
      Condition 1: kind = group
                   AND
      Condition 2: spec.type exists
```

Each condition is either on the form `<key>`, or on the form `<key>=<value>`.
The first form asserts on the existence of a certain key (with any value), and
the second asserts that the key exists and has a certain value. All checks are
always case _insensitive_.

In all cases, the key is a simplified JSON path in a given piece of entity data.
Each part of the path is a key of an object, and the traversal also descends
through arrays. There are two special forms:

- Array items that are simple value types (such as strings) match on a key-value
  pair where the key is the item as a string, and the value is the string `true`
- Relations can be matched on a `relations.<type>=<targetRef>` form

Let's look at a simplified example to illustrate the concept:

```json
{
  "a": {
    "b": ["c", { "d": 1 }],
    "e": 7
  }
}
```

This would match any one of the following conditions:

- `a`
- `a.b`
- `a.b.c`
- `a.b.c=true`
- `a.b.d`
- `a.b.d=1`
- `a.e`
- `a.e=7`

Some more real world usable examples:

- Return all orphaned entities:

  `/entities?filter=metadata.annotations.backstage.io/orphan=true`

- Return all users and groups:

  `/entities?filter=kind=user&filter=kind=group`

- Return all service components:

  `/entities?filter=kind=component,spec.type=service`

- Return all entities with the `java` tag:

  `/entities?filter=metadata.tags.java`

- Return all users who are members of the `ops` group (note that the full
  [reference](references.md) of the group is used):

  `/entities?filter=kind=user,relations.memberof=group:default/ops`

#### Field selection

By default the full entities are returned, but you can pass in a `fields` query
parameter which selects what parts of the entity data to retain. This makes the
response smaller and faster to transfer, and may allow the catalog to perform
more efficient queries.

The query parameter value is a comma separated list of simplified JSON paths
like above. Each path corresponds to the key of either a value, or of a subtree
root that you want to keep in the output. The rest is pruned away. For example,
specifying `?fields=metadata.name,metadata.annotations,spec` retains only the
`name` and `annotations` fields of the `metadata` of each entity (it'll be an
object with at most two keys), keeps the entire `spec` unchanged, and cuts out
all other roots such as `relations`.

Some more real world usable examples:

- Return only enough data to form the full ref of each entity:

  `/entities?fields=kind,metadata.namespace,metadata.name`

### Ordering

By default the entities are returned in an undefined, but stable order. You can
pass in one or more `order` query parameters to affect that ordering.

Each parameter starts either with `asc:` for ascending lexicographical order or
`desc:` for descending (reverse) lexicographical order, followed by a
dot-separated path into an entity's keys. The ordering is case insensitive. If
more than one order directive is given, later directives have lower precedence
(they are applied only when directives of higher precedence have equal values).

Example:

```text
/entities?order=asc:kind&order=desc:metadata.name
```

This will order the output first by kind ascending, and then within each kind
(if there's more than one of a given kind) by their name descending. When given
a field that does NOT exist on all entities in the result set, those entities
that do not have the field will always be sorted last in that particular order
step, no matter what the desired order was.

#### Pagination

You may pass the `offset` and `limit` query parameters to do classical
pagination through the set of entities. There is also an `after` query parameter
to return the next page of results after the previous one when performing cursor
based pagination.

Each paginated response that has a next page of data, will have a `Link`,
`rel="next"` header pointing to the query path to the next page.

Example: Getting the first page:

```text
GET /entities?limit=2
HTTP/1.1 200 OK
link: </entities?limit=2&after=eyJsaW1pdCI6Miwib2Zmc2V0IjoyfQ%3D%3D>; rel="next"

[{"metadata":{...
```

Getting the next page, since we detect the presence of the `Link` header:

```text
GET /entities?limit=2&after=eyJsaW1pdCI6Miwib2Zmc2V0IjoyfQ%3D%3D
HTTP/1.1 200 OK
link: </entities?limit=2&after=eyJsaW1pdCI6Miwib2Zmc2V0Ijo0fQ%3D%3D>; rel="next"

[{"metadata":{...
```

### `GET /entities/by-uid/<uid>`

Gets an entity by its `metadata.uid` field value.

The return type is JSON, as a single [`Entity`](descriptor-format.md), or a 404
error if there was no entity with that UID.

### `DELETE /entities/by-uid/<uid>`

Deletes an entity by its `metadata.uid` field value. The catalog schedules
updates to related entities as part of the deletion. If scheduling fails,
the deletion is rolled back. The updates themselves happen asynchronously.

> **Note:** This method of deletion is appropriate for orphaned entities, but
> not for removal of "live" entities that are actively being updated by a
> location. Please read below.

The most common user flow is that you register a location (see below), and then
the catalog keeps itself up to date with that location and the subtree of things
that may spawn from it. This means that the catalog is a live-updating view of
an actual authoritative data source. If there's something keeping the entity
"alive" in the catalog, it will just reappear shortly after deletion with the
method described in this section. To properly remove entities, you typically
want to instead unregister the location that causes the entity to appear.

However if you have an orphaned entity, for example after removing the reference
to its file from a `Location` entity, or if a processor has stopped producing
your entity, then this deletion method is appropriate.

The return type is always an empty 204 response, whether an entity with this UID
existed or not.

### `GET /entities/by-name/<kind>/<namespace>/<name>`

Gets an entity by its `kind`, `metadata.namespace`, and `metadata.name` field
value. These are special in that they form the entity's unique
[reference](references.md) triplet.

The return type is JSON, as a single [`Entity`](descriptor-format.md), or a 404
error if there was no entity with that reference triplet.

### `GET /entities/by-name/{kind}/{namespace}/{name}/ancestry`

Get an entity's ancestry by entity ref.

### `POST /entities/by-refs`

Gets a batch of entities by their entity refs. This is useful in contexts where
you want to fetch a large number of specific entities efficiently, for example
in GraphQL resolvers.

The request body is JSON, on the form

```json
{
  "entityRefs": ["component:default/foo", "api:default/bar"],
  "fields": ["kind", "metadata.name"]
}
```

where each `entityRefs` entry is an entity ref that you want to fetch. The
`fields` array is optional and works the same way as the `GET /entities` fields
above, e.g. it's used to fetch only certain slices of each entity.

The return type is JSON, on the form

```json
{
  "items": [{ "kind": "Component", "metadata": { "name": "foo" } }, null]
}
```

where the `items` array has _the same length_ and _the same order_ as the input
`entityRefs` array. Each element contains the corresponding entity data, or
`null` if no entity existed in the catalog with that ref.

### `POST /refresh`

Refresh the entity related to `entityRef`.

Request body is JSON, on the form

```json
{
  "entityRef": "<string>"
}
```

### `POST /validate-entity`

Validate that a passed in entity has no errors in schema.

Request body is JSON, on the form

```json
{
  "location": "<string>",
  "entity": {}
}
```

## Entity changes

:::caution[Experimental]
These endpoints are experimental and may change.
:::

These endpoints let a consumer follow changes to the catalog instead of
reading the whole catalog over and over. They return the refs of entities that
may have changed, in the order the changes were committed, including
deletions. The feed only covers changes since the catalog started tracking
them. Entities that haven't changed since then, and deletions made by
instances that didn't track them yet, for example during a rolling upgrade,
aren't in the feed.

A change is a hint, not a diff. Read the current state of each returned ref
through [`POST /entities/by-refs`](#post-entitiesby-refs). A ref of an entity
that has been deleted, or that you aren't allowed to see, comes back as
`null`. The same ref can be returned again without any visible change, so
consumers must be idempotent.

A typical consumer starts like this:

1. Get a starting position: read `POST /entities/changes` from `end`, and keep
   the returned cursor.
2. Read the entities it needs through
   [`GET /entities/by-query`](#get-entitiesby-query), following the returned
   cursors.
3. Read changes from the starting position, and apply them. To read them
   through a subscription, create it from the cursor of step 1.

Anything that changes during step 2 is delivered again in step 3, so nothing
is missed. Always do the full read in step 2, rather than reading the feed
from `start`, since the feed doesn't include entities that haven't changed
since the catalog started tracking changes. Don't use offsets or custom sort fields in step 2: when an entity
is deleted between pages, an offset can skip a different entity that never
changes, and so never shows up in the feed either.

You can limit the changes to a list of entity refs. The feed only keeps the
latest change for each ref, so changes that happen between two of your reads
show up as one. For example, if an entity is deleted and another one is
created with the same ref, you may only see the ref once, and reading it back
gives you the new entity. Check `metadata.uid` in the entities you read back
if you need to notice that it was replaced. To follow other subsets of the
catalog, read all changes and filter on the entities you read back.

If your access to the catalog depends on permission conditions, the results
are filtered for you and marked with `filtered: true`. Deletions are left out
of filtered results, since a deleted entity can't be checked against the
conditions any more, and you won't be told when you lose access to an entity.
A consumer that keeps a copy of the catalog should therefore read it in full
again now and then.

### `POST /entities/changes`

Reads changed refs after a position. The request body is JSON, on the form

```json
{
  "from": "end",
  "entityRefs": ["user:default/jane", "group:default/team"],
  "limit": 100,
  "block": true
}
```

- `from`: where to read from. Either `start` to read every change in the
  feed, `end` to only read changes from now on, or a cursor from an earlier
  response. Required.
- `entityRefs`: only read changes to these entity refs, at most 100.
- `limit`: the maximum number of refs to return, 100 by default and at most 1000.
- `block`: if `true` and nothing new is available, the response has status
  `202` and is held open until there may be new changes, or for about ten
  seconds. Read again from the cursor in its body when it ends.

The response is JSON, on the form

```json
{
  "items": [{ "entityRef": "component:default/foo" }],
  "pageInfo": { "cursor": "eyJ2IjoxLCJn..." }
}
```

The list of items can be empty while there are more changes to read. Always
continue from the returned cursor. A cursor is only a position in the feed,
which is the same for every reader, so pass the other fields again with every
request. You can change them between requests, for example to block only once
you have caught up.

A cursor stays valid for as long as the catalog database does. If the database
is restored from a backup, start over from a full read. Reading from a cursor
that is beyond the latest change responds with `400`.

### `POST /entities/changes/subscriptions`

Creates a subscription, or marks an existing one as active. A subscription
keeps track of a consumer's position on the server, and several replicas of
the same consumer can share it. Call this every time a consumer starts.

A subscription belongs to the user or service that created it, and its ID is
scoped to that caller. All replicas of a backend plugin share the plugin's
identity, so they share its subscriptions. A different caller that uses the
same ID gets a separate subscription with its own position, so callers with
different identities can't share a subscription, and a caller whose identity
changes, for example a plugin that is renamed, starts a new one. Callers
without an identity can't use subscriptions; they can still use
`POST /entities/changes`.

External services that call with tokens from a JWKS issuer are identified by
the subject of their tokens. If you configure more than one JWKS issuer, give
each of them a distinct `subjectPrefix`, as described in
[Service-to-Service Auth](../../auth/service-to-service-auth.md). Otherwise
services from different issuers that use the same subject are treated as the
same caller, and share each other's subscriptions.

The request body is JSON, on the form

```json
{
  "subscriptionId": "my-service",
  "from": "end",
  "entityRefs": ["user:default/jane", "group:default/team"]
}
```

All fields are optional. Without a `subscriptionId`, a random one is created.
`from` takes the same values as for `POST /entities/changes`, including a
cursor from it, and is `end` by default. Where the subscription starts and its
entity refs are set when it is created and can't change later. Asking for
different entity refs responds with `409`.
Subscriptions are deleted after about 30 days without use.

### `POST /entities/changes/subscriptions/<subscriptionId>/read`

Reads a batch of changed refs from a subscription. The optional request body
takes the same `limit` and `block` fields as `POST /entities/changes`, for
example `{ "limit": 100, "block": true }`. The response is JSON, on the form

```json
{
  "items": [{ "entityRef": "component:default/foo" }],
  "ackId": "2a9d7e4c-..."
}
```

The response is marked with `filtered: true` when the results are filtered by
permission conditions. A response with no `ackId` and no items means that
there was nothing to send yet. With `block` set, read again right away, since
the subscription may have moved past changes that you aren't allowed to see.

When the response has an `ackId`, handle the batch and then acknowledge it.
Until then, reads of the same subscription return nothing. A batch that isn't
acknowledged within about 30 seconds is sent again, and acknowledging it after
that responds with `404`. Choose a `limit` that lets a batch be handled well
within that time, and release a batch you won't finish, for example when
shutting down.

### `POST /entities/changes/subscriptions/<subscriptionId>/ack/<ackId>`

Acknowledges a batch, so that the subscription moves past it. Responds with
`204`, or `404` if the batch has already been sent again or the subscription
doesn't exist for the caller.

### `POST /entities/changes/subscriptions/<subscriptionId>/nack/<ackId>`

Releases a batch without acknowledging it, so that it can be read again right
away, for example when a consumer is shutting down. Don't use it for errors
that will happen again, since the subscription then can't move on. Responds
with `204`, or `404` like for acknowledging.

### `DELETE /entities/changes/subscriptions/<subscriptionId>`

Deletes a subscription. Use it when a consumer is retired, rather than waiting
for the subscription to expire. Responds with `204`, or `404` if the
subscription doesn't exist for the caller.

## Locations

### `GET /locations`

Lists locations.

Response type is JSON, on the form

```json
[
  {
    "data": {
      "id": "b9784c38-7118-472f-9e22-5638fc73bab0",
      "target": "https://git.example.com/example-project/example-repository/blob/main/catalog-info.yaml",
      "type": "url"
    }
  }
]
```

### `GET /locations/{id}`

Gets a location by it's location ID.

Response type is JSON, on the form

```json
{
  "id": "b9784c38-7118-472f-9e22-5638fc73bab0",
  "target": "https://git.example.com/example-project/example-repository/blob/main/catalog-info.yaml",
  "type": "url"
}
```

### `GET /locations/by-entity/{kind}/{namespace}/{name}`

Gets a location referring to a given entity.

Response type is JSON, on the form

```json
{
  "id": "b9784c38-7118-472f-9e22-5638fc73bab0",
  "target": "https://git.example.com/example-project/example-repository/blob/main/catalog-info.yaml",
  "type": "url"
}
```

### `GET /entity-facets?facet=<string>&facet=<string>&filter=<string>&filter=<string>`

Get all entity facets that match the given filters.

Response type is JSON, on the form

```json
{
  "facets": [
    {
      "value": "<string>",
      "count": 1
    }
  ]
}
```

### `POST /locations`

Adds a location to be ingested by the catalog.

If successful the response code will be `HTTP/1.1 201 Created` and a JSON on the form

```json
{
  "entities": [],
  "location": {
    "id": "b9784c38-7118-472f-9e22-5638fc73bab0",
    "target": "https://git.example.com/example-project/example-repository/blob/main/catalog-info.yaml",
    "type": "url"
  }
}
```

If the location already exists the response will be `HTTP/1.1 409 Conflict` and a JSON on the form

```json
{
  "error": {
    "message": "Location url:https://git.example.com/example-project/example-repository/blob/main/catalog-info.yaml already exists",
    "name": "ConflictError",
    "stack": "ConflictError: Location url:https://git.example.com/example-project/example-repository/blob/main/catalog-info.yaml already exists\n..."
  },
  "request": {
    "method": "POST",
    "url": "/locations"
  },
  "response": {
    "statusCode": 409
  }
}
```

Supports the `?dryRun=true` query parameter, which will perform validation and not write anything to the database. In the event of successfully passing validation, the `entities` field of the response JSON will be populated with entities present in the location.

### `POST /analyze-location`

Validate a given location.

Request body is JSON, on the form

```json
{
  "location": {
    "type": "<string>",
    "target": "<string>"
  },
  "catalogFileName": "<string>"
}
```

And Response type is JSON, on the form

```json
{
  "generateEntities": [
    {
      "fields": [
        {
          "description": "<string>",
          "value": "<string>",
          "state": "needsUserInput",
          "field": "<string>"
        },
        {
          "description": "<string>",
          "value": {},
          "state": "analysisSuggestedNoValue",
          "field": "<string>"
        }
      ],
      "entity": {}
    }
  ],
  "existingEntityFiles": [
    {
      "entity": "<Entity>",
      "isRegistered": "<boolean>",
      "location": {
        "target": "<string>",
        "type": "<string>"
      }
    }
  ]
}
```

### `DELETE /locations/{id}`

Delete a location by its id. On success response code will be `HTTP/1.1 204 No Content`.

## Other

TODO
