---
id: life-of-an-entity
title: The Life of an Entity
sidebar_label: The Life of an Entity
description: The life cycle of entities, from being introduced into the catalog, through processing, to being removed again
---

This document gives a high level overview of the catalog backend, and the
technical processes involved in making entities flow through it. It is mainly
aimed at developers who want to understand the internals while installing or
extending the catalog. However, it can be informative for other personas too.

## Key Concepts

The catalog forms a hub of sorts, where entities are ingested from various
authoritative sources and held in a database, subject to automated processing,
and then presented through an API for quick and easy access by Backstage and
others. The most common source is [YAML files](descriptor-format.md) on a
standard format, living in version control systems near the source code of
systems that they describe. Those files are registered with the catalog and
maintained by the respective owners. The catalog makes sure to keep itself up to
date with changes to those files.

The main extension points where developers can customize the catalog are:

- _Entity providers_, that feed initial raw entity data into the catalog,
- _Policies_, that establish baseline rules about the shape of entities,
- _Processors_, that validate, analyze, and mutate the raw entity data into its
  final form.

The high level processes involved are:

- _Ingestion_, where entity providers fetch raw entity data from external
  sources and seed it into the database,
- _Processing_, where the policies and processors continually treat the ingested
  data and may emit both other raw entities (that are also subject to
  processing), errors, relations to other entities, etc.,
- _Stitching_, where all of the data emitted by various processors are assembled
  together into the final output entity.

An entity is not visible to the outside world (through the catalog API), until
it has passed through the last process and landed among the final entities.

![General overview](../../assets/features/catalog/life-of-an-entity_overview.svg)

The details of these processes are described below.

## Ingestion

Each catalog deployment has a number of _entity providers_ installed. They are
responsible for fetching data from external authoritative sources in any way
that they see fit, translating those into entity objects, and notifying the
database when those entities are added or removed. These are the _unprocessed
entities_ that will be subject to later processing (see below), and they form
the very basis of existence for entities. If there were no entity providers, no
entities would ever enter the system.

Several sources can supply the same [entity reference](./references.md).
The catalog keeps a separate _candidate_ for each source and reference. For
provider output, the source is the exact, case-sensitive provider name. For a
child emitted during processing, the source is the specific parent candidate,
not just the parent's reference. Two parents with the same reference can
therefore produce separate candidates for the same child.

The catalog processes each candidate independently, but [stitching](#stitching)
publishes at most one entity per reference. When a provider withdraws a
candidate, it doesn't remove another source's candidate.

![Ingestion overview](../../assets/features/catalog/life-of-an-entity_ingestion.svg)

There are two providers installed by default: the one that deals with user
registered locations (e.g. URLs to YAML files), and the one that deals with
static locations in the app-config. You can add more third party providers by
passing them to the catalog builder in your backend initialization code, and you
can easily write your own.

An entity provider is a class that implements the `EntityProvider` interface. It
has three main parts:

- The identity: Each provider instance has a unique, stable identifier that the
  database can use to keep track of the originator of each unprocessed entity.
- The connection: During backend startup, each provider is attached to the
  catalog runtime.
- The stream of events: During its lifetime, the provider can issue change
  events to the runtime at any point in time, to modify its set of unprocessed
  entities.

It is entirely up to the provider to choose how and when it produces these
change events. For example, the app-config provider only fires off an update at
startup and then lies dormant. The location database provider does an initial
update at startup, and then small delta updates every time a location database
change is detected. The LDAP provider is driven externally by a timer loop that
occasionally triggers a full update. Some future provider may be entirely event
driven, feeding off an event bus or web hook. There is no magic coordination
among providers; if they need to arrange synchronization or locking among
themselves for example to avoid duplicate work across multiple catalog service
machines, they need to handle that out-of-band.

The entities that are emitted get some coarse validation applied to them, to
ensure that they at least adhere to the most basic schema rules about how an
entity should be shaped. For example, they need to have a `kind`, a
`metadata.name`, and optionally a `metadata.namespace`, among others. Apart from
that, the ingestion stage considers its work done, and stores the unprocessed
entities to be picked up at a later time by the processing system. This means
that the more precise validation rules that you put in place on entities are
_not_ yet applied at this stage.

## Processing

Every unprocessed entity comes with a timestamp, which tells at what time that
the processing loop should next try to process it. When the entity first
appears, this timestamp is set to "now" - asking for it to be picked up as soon
as possible.

If the catalog receives updated input or a refresh request while processing
an entity, it discards any remaining output from the earlier run. Frequent
refresh requests, for example from a burst of source control events, can
delay updates until a run finishes without interruption. The last published
version remains available in the meantime.

A child keeps its processing schedule when it becomes an orphan or when its
parent emits it again with unchanged content and location key. Stitching updates
the orphan annotation without interrupting processing.

Each catalog deployment has a number of _processors_ installed. They are
responsible for receiving unprocessed entities that the catalog decided are due
for processing, and then running that data through a number of processing
stages, mutating the entity and emitting auxiliary data about it. When all of
that is done, the catalog takes all of that information and stores it as the
processed entity, and errors and relations to other entities separately. Then,
the catalog checks to see what entities are touched by that output, and triggers
the final assembly of those (see Stitching below).

![Processing overview](../../assets/features/catalog/life-of-an-entity_processing.svg)

Entities are always processed one by one, but all of your catalog service hosts
collaborate in doing so to distribute the load. Note how each processor can
contribute to one or more of the fixed steps in the processing pipeline. First
all of the processors' contributions to one step are run in the order that the
processors were registered, then all of their contributions to the next step in
the same order, and so on.

:::note[Technical note]

Processors registered from the same catalog module always run
in the registration order, but this does not apply over multiple catalog modules as
the order of registration depends on the order in which the modules are loaded
by the framework.

It's possible to customize the order of the processors by modifying the
`catalog.processorOptions.<processorName>.priority` configuration option.
The default priority is `20`, and lower value means that the processor runs earlier.

:::

Each step has the opportunity to optionally modify the entity, and to optionally
emit other information. For example, the processor might look at information in
the `spec` field of the entity, and emit relations that correspond to those
declarations. If the processor emits an entity, then that entity gets stored
verbatim with a timestamp saying that it, too, should be processed as soon as
possible. If errors are emitted, then that signals that something is wrong with
the entity and that it should not replace whatever previously error-free version
we had among the final entities. If relations are emitted, then they are put in
a dedicated relations table to be picked up by the stitching process below.

Processors should emit each child [entity reference](./references.md) only
once per parent processing run. If several steps emit the same child, including
locations that become `Location` entities, the catalog uses the **first non-empty
location key and the last definition with that key**. If no emission has a key,
the last definition wins. The catalog never merges fields.

For example, if a parent emits `component:default/payments` with keys `a`, `b`,
then `a`, the catalog uses the third definition, even if the stored key is `b`.
The same rule applies within a
[provider mutation](./external-integrations/entity-providers.md#location-keys).
Location dry runs still report duplicate nested entities as errors.

The catalog skips a child emission if it repeats the parent's own reference,
repeats an ancestor's reference, or would give the child more than 32 ancestors.
It logs a warning and continues processing the parent and its other children.

> The catalog tracks which parent candidate emitted each child. These links
> are distinct from entity relations. They determine which candidates become
> [orphaned](#orphaning) or are [deleted](#implicit-deletion).

When the final step has completed, and no errors were encountered, the processed
entity and all of the relations are finally persisted in the database. Then the
catalog considers this entity, and all of the entities it had relations to,
subject for stitching.

It is worth noting here that the processing does not lead to deletion or
unregistration of entities; it can only call new entities into existence or
update entities that it has previously called into existence. More about that
later.

## Stitching

Stitching selects one _winner_ for each entity reference and updates the
catalog API and search results. It never merges competing definitions.

1. Only candidates with a successful processing result can win. A later
   processing error doesn't discard the last successful result.
2. If any eligible candidate has a non-empty `locationKey`, only candidates
   with non-empty keys can win. The key values don't rank the candidates.
3. The current winner stays published if it still qualifies. Otherwise, the
   candidate that first processed successfully wins, with ties broken by UID.

For example, suppose the published entity has no location key. If a second
provider supplies a candidate with a key, the catalog switches to it after
successful processing. If that provider
withdraws it, the catalog can publish the first provider's latest processed
result without waiting for another import. `metadata.uid` belongs to the
winning candidate, so it changes when the winner changes. If no processed
candidate remains, the reference disappears from the catalog API.

When multiple candidates exist, the winner's `status.items` includes a
`backstage.io/catalog-processing` warning with the number of other candidates,
including those that haven't processed successfully. The catalog no longer
emits `experimental.catalog.conflict` events.

:::note

The search table mentioned here is not related to the core Search
feature of Backstage. It's rather the table that backs the ability to filter
catalog API query results.

:::

![Stitching overview](../../assets/features/catalog/life-of-an-entity_stitching.svg)

The diagram shows how the stitcher reads from several sources:

- The processed entity, as returned from the processing step
- The errors, if any, that were emitted by the processing step
- All relations that were emitted by the processing step, as well as any
  relations emitted by _other_ entity processing steps that happen to point at
  the current entity

Only relations emitted by winning candidates contribute to the published
relations, including incoming relations from other entities.

:::note[Technical note]

Whether the entity will be stitched depends on the entity hash value,
which is calculated based on the entity body, relations, errors, referred entities,
and entity parents after the processing. The hash value changes if any of these components
change. The hash value is then compared to hash value from the previous processing of the
entity and if they are different, the entity is stitched again.
In entity body, changes in array order, for example `metadata.tags`, changes the hash
value. It is a good idea to monitor the stitched entities count in the catalog as it
might cause performance issues if the number of entities gets too high.

:::

The stitching is currently a fixed process, that cannot be modified or extended.
This means that any modifications you want to make on the final result, has to
happen during ingestion or processing.

## Errors

Errors during the ingestion and processing of entities can happen in a variety
of ways, and they may happen at a far later point in time than when they were
registered. For example, a registered file may get deleted in the remote system,
or the user may accidentally change the file contents in such a way that they
cannot be parsed successfully, etc.

There are two main ways that these errors are surfaced.

First, the catalog backend will emit events using the [events backend plugin](https://github.com/backstage/backstage/tree/master/plugins/events-node). You can subscribe to the events. The events should contain
sufficient information for a reader to find the causes for errors. See the [configuration documentation](./configuration.md#subscribing-to-catalog-errors) for how to subscribe and log these error events.
Since these events are typically not easily found by end users, this can mainly be a useful
tool for Backstage operators who want to debug problems either with statically
registered entities that are under their control, or to help end users find
problems.

> Prior to Backstage version v1.26.0 and `@backstage/plugin-catalog-backend` v1.21.9 catalog errors were logged by default.

Second, for most classes of errors, the entity itself will contain a status
field that describes the problem. The contents of this field is shown at the top
of your entity page in Backstage, if you have placed the corresponding error
callout component (`EntityProcessingErrorsPanel`) there.

We are still working to improve the surfacing and observability around
processing loop errors.

## Orphaning

When a successful processing run no longer emits a previous child, that
child candidate becomes _orphaned_, even if another source supplies the same
reference. Only the original parent candidate can reclaim it by emitting the
child again. A different source creates its own candidate, even if it uses the
same location key.

Until deleted, an orphan competes under the usual [stitching rules](#stitching).
If it wins, the published entity carries `backstage.io/orphan: 'true'` and the
catalog page shows its orphan status. With `catalog.orphanStrategy: keep`, a
keyed orphan can remain the winner indefinitely, even when another source
supplies an active keyed candidate.

Orphaning can occur in several different scenarios.

- If a catalog-info YAML file is moved from one place to another in the version
  control system without updating the registration in the catalog, it will
  effectively become orphaned "by" that registered location
- If the user edits a corresponding parent catalog-info YAML file removing the
  entity's entry - for example in the case of a `Location` parent entity,
  orphaning can happen if editing or removing the `target`/`targets` lines
  pointing to the file containing the child entity.
- Another common cause is large batch processors such as the ones that crawl
  through remote systems looking for entities, no longer finding something that
  it used to find before. Maybe the data was moved, or deleted, in the remote
  system. So for example when a person leaves the company an LDAP org discovery
  processor might leave an orphaned `User` entity behind. Note that this only
  applies to processors - ingestion that happens using entity providers work
  differently, described below.

> Note that removing a file, or accidentally corrupting a file so that it cannot
> be read successfully, does _not_ lead to orphaning. Hard errors, including the
> inability to find or read a distinct remote, are marked as such on the entity
> to inform the owner that something is wrong. But processing and other
> behaviors continue as usual.

When you move an entity between registered locations, the new location can
supply its candidate before the old orphan is deleted. If the new candidate
has already processed successfully, it can take over at the next stitch after
cleanup. Otherwise, the entity may briefly disappear.

The default behavior of the catalog is to automatically remove orphaned
entities. However, if you want to keep them instead, you can disable the
automated cleanup with the following app-config option.

```yaml
catalog:
  orphanStrategy: keep
```

## Implicit Deletion

When a [provider](external-integrations/entity-providers.md#provider-mutations)
removes a candidate, the catalog immediately deletes it and
its still-attached descendants. This doesn't delete previously detached
orphans or candidates from other sources, even if they have the same references.

URLs to yaml files that you register using either the Create button or add to
your app-config, are both handled by entity providers. That means that this
implicit deletion mechanism comes into play in some everyday circumstances.
Let's illustrate.

Imagine that you have a monorepo, with a single `Location` entity in a
catalog-info file at the root, and that entity points to three other
catalog-info files in the repo with a `Component` entity in each one.

```text
/
  feature_one/
    catalog-info.yaml     <- kind: Component
  feature_two/
    catalog-info.yaml     <- kind: Component
  feature_three/
    catalog-info.yaml     <- kind: Component
  catalog-info.yaml       <- kind: Location
```

If you register the root `Location` entity, the actual effect is that _five_
entities appear in the catalog. First, one that is named `generated-`-something,
which corresponds to the registered URL itself. That's the one that the provider
has put in its "bucket". Then, as processing loops chug along, the `Location`
entity you pointed to appears as a child of that, and then the three `Component`
entities appear in turn as children of the `Location`.

As an end user of the Backstage interface, you may now want to delete one of the
three `Component` entities. You do that by visiting the three-dots menu in the
top right of an entity view. The popup dialog that appears will inform you that
actually this entity belongs to a certain root, and that you may want to remove
that root instead (which corresponds to unregistering the originally registered
URL). If you choose to do so, _all_ of the aforementioned five entities will
actually be deleted in the same operation.

If you did not want to perform this aggressive pruning, you might have instead
chosen to remove one of the `target` rows of your `Location` catalog-info file,
and then deleted the catalog-info file that contained the `Component` you wanted
to get rid of. Now the catalog would be left with an orphaned component, and you
would instead be able to use the explicit deletion (see below) to delete that
single component.

## Explicit Deletion

The catalog and its REST API also permits direct deletion of individual
entities. This makes sense to do on orphaned entities; entities that aren't
being actively kept up to date by any parent entities. The popup interface under
the three-dots menu option of entity views does offer this option, and the
orphaned status can be seen in an info box at the top of the entity's overview
page.

However, if you were to try to do an explicit deletion on an entity that's
being kept actively updated by a parent entity, it would just reappear again
shortly thereafter when the processing loops reconsider the parent entity that's
still in there.
