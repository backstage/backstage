---
id: filter-catalog
title: Filtering the Catalog
description: Filtering the Catalog.
---

Audience: All

## Overview

The [Catalog](../references/glossary.md#software-catalog) can be filtered by any combination of owner, [kind](../references/glossary.md#kind), type, lifecycle, processing status, [namespace](../references/glossary.md#namespace-catalog-plugin), and [name](../references/glossary.md#name). [Catalog filters](../features/software-catalog/catalog-customization.md#catalog-filters) provides information on how to modify the available filter criteria.

![Catalog filter options](../assets/uiguide/catalog-filter-options.png)

The [Technical Overview](../overview/technical-overview.md#software-catalog-system-model) provides a description of the types of [entities](../references/glossary.md#entity) displayed in the Catalog.

## Filtering the Catalog

You can filter the Catalog using a combination of the following:

- **Filter by name**

  Enter one or more consecutive letters into the `Filter` field. As you type the letters, the entities whose names do not contain that string will be filtered out of the displayed list.

  ![Filter catalog by name](../assets/uiguide/filter-by-name.png)

- **Filter by kind**

  Use the `Kind` dropdown list to select which kind of entity to show in the list:

  - [API](../references/glossary.md#api)
  - [Component](../references/glossary.md#component-catalog-plugin)
  - Group
  - Location
  - [System](../references/glossary.md#system-catalog-plugin)
  - Template
  - User

- **Filter by Type**

  Use the `Type` dropdown list to select which type of entity to show in the list. The selections available in the dropdown list depend on the kind of entity selected in the `Kind` list, and the types of entity you have registered for that kind.

- **Filter by Owner**

  Use the `Owner` dropdown to filter the Catalog list by who owns the entity.

- **Filter by Lifecycle**

  Use the `Lifecycle` dropdown to filter the Catalog list by lifecycle.

- **Filter by Processing Status**

  Use the `Processing Status` dropdown to restrict the displayed list to only include those entities which are [orphaned](../features/software-catalog/life-of-an-entity.md#orphaning) or [in error](../features/software-catalog/life-of-an-entity.md#errors).

- **Filter by Namespace**

  Use the `Namespace` dropdown to filter the catalog list by namespace associated with the entity.
