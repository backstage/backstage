---
id: finding-who-owns-something
title: Finding who owns something
description: Find the owner of an entity in the Catalog and how to contact them
---

Audience: All

When you depend on a service, API, or other entity in the Catalog, you may need to reach the people who maintain it, for example to ask a question, report a problem, or request a change. Every entity in the Catalog has an owner, which is usually a group, such as a team.

## Finding the owner of an entity

To find the owner of an entity:

1. Select `Home` in the sidebar.
2. Find the entity in the Catalog, either by browsing, [filtering the Catalog](./filter-catalog.md), or using search.
3. Select the entity to open its details page.
4. In the `About` card, find the `Owner` field.

The `Owner` field links to the group or user that owns the entity. Select it to open the owner's page.

## Contacting the owner

The owner's page shows the contact information that your organization has added to the Catalog. On a group page, look for:

- The group's email address, in the group profile card.
- The `Links` card, which can include links such as a team chat channel, a support page, or an issue tracker.
- The `Members` card, which lists the people in the group and their email addresses.

If the owner is a user rather than a group, their page shows their email address in the profile card.

If you can't find any contact information on the owner's page, ask your Backstage administrators how ownership and contact details are managed in your organization.

## For administrators: making owners easy to contact

Users can only find contact information that's recorded in the Catalog. To make sure the owner of each entity can be reached, add the following to your `Group` entities:

- An email address in [`spec.profile.email`](../features/software-catalog/descriptor-format.md#specprofile-optional).
- Links to the group's preferred contact channels in [`metadata.links`](../features/software-catalog/descriptor-format.md#links-optional), such as a chat channel or support page.

For example:

```yaml
apiVersion: backstage.io/v1alpha1
kind: Group
metadata:
  name: payments-team
  links:
    - url: https://chat.example.com/channels/payments-support
      title: Payments support channel
      icon: chat
    - url: https://issues.example.com/projects/PAY
      title: Report an issue
spec:
  type: team
  profile:
    displayName: Payments Team
    email: payments-team@example.com
  children: []
```

See [Kind: Group](../features/software-catalog/descriptor-format.md#kind-group) for the full list of fields you can set on a group.
