> For the complete documentation index, see [llms.txt](/llms.txt)

# Organization and Profiles

> How to view and configure user profiles, group pages, and organization cards in Backstage

Users and groups in the Software Catalog are displayed with profile, membership, and ownership cards provided by `@backstage/plugin-org`, which ships in `create-app` templates.

## What You Get

### Group page

Group pages show team details, members, and owned entities:

![Group page example](../../assets/software-catalog/group-page-example.png)

### User profile

User pages show profile details, group memberships, and ownership:

![User profile example](../../assets/software-catalog/user-profile-example.png)

## Configuring Entity Cards

All four cards are enabled by default:

- `entity-card:org/group-profile` (shown on `Group` entities)
- `entity-card:org/members-list` (shown on `Group` entities)
- `entity-card:org/ownership` (shown on `Group` and `User` entities)
- `entity-card:org/user-profile` (shown on `User` entities)

List them under `app.extensions` in `app-config.yaml` when you want to set options or control card ordering (see [Catalog Customization — Entity page](https://backstage.io/docs/features/software-catalog/catalog-customization.md#entity-page) for ordering and entity filters):

```yaml title="app-config.yaml"
app:
  extensions:
    - entity-card:org/group-profile
    - entity-card:org/members-list:
        config:
          showAggregateMembersToggle: true
          initialRelationAggregation: direct
    - entity-card:org/ownership:
        config:
          initialRelationAggregation: aggregated
          ownedKinds:
            - Component
            - API
            - System
            - Resource
    - entity-card:org/user-profile:
        config:
          maxRelations: 10
          hideIcons: false
```

### `entity-card:org/members-list`

| Key                          | Type                       | Default    | Description                                                                                           |
| ---------------------------- | -------------------------- | ---------- | ----------------------------------------------------------------------------------------------------- |
| `initialRelationAggregation` | `'direct' \| 'aggregated'` | `'direct'` | Starting member list mode: direct members only, or including members from descendant groups.          |
| `showAggregateMembersToggle` | `boolean`                  | `false`    | Shows a toggle in the card header to switch between direct and aggregated (descendant) group members. |

### `entity-card:org/ownership`

| Key                          | Type                       | Default                                      | Description                                                                                    |
| ---------------------------- | -------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `initialRelationAggregation` | `'direct' \| 'aggregated'` | `'aggregated'` (User) / `'direct'` (Group)   | Starting ownership mode: direct ownership, or aggregated across child groups.                  |
| `showAggregateMembersToggle` | `boolean`                  | `true`                                       | Shows a toggle in the card header to switch between direct and aggregated ownership relations. |
| `ownedKinds`                 | `string[]`                 | `['Component', 'API', 'System', 'Resource']` | Entity kinds included in the ownership card.                                                   |

### `entity-card:org/user-profile`

| Key            | Type      | Default | Description                                                               |
| -------------- | --------- | ------- | ------------------------------------------------------------------------- |
| `maxRelations` | `number`  | -       | Maximum number of group links displayed before collapsing the rest.       |
| `hideIcons`    | `boolean` | `false` | Hides the icons next to email and group entries in the user profile card. |

### `entity-card:org/group-profile`

Displays the group avatar, name, email, and parent/child group links. It has no card-specific config options beyond the standard entity card fields such as `filter`.

### Custom member avatars

The members list and user profile cards render avatars with the shared `UserAvatar` component from `@backstage/plugin-org`. By default it reads `entity.spec.profile.picture` and falls back to initials when unset. Avatar rendering is not configured via `app-config.yaml`; override `UserAvatar` using the [swappable components](https://backstage.io/docs/frontend-system/building-plugins/swappable-components.md) API.

## Sidebar Shortcut

`MyGroupsSidebarItem` gives signed-in users quick access to their groups in the sidebar (hidden when logged out or not in any group):

- **Member of one group**: displays a single sidebar item.

  ![Single group sidebar item](../../assets/software-catalog/mygroupssidebaritem-single.png)

- **Member of multiple groups**: displays a menu listing each group.

  ![Multiple groups sidebar item](../../assets/software-catalog/mygroupssidebaritem-multiple.png)

Because it renders conditionally based on the signed-in user, add `MyGroupsSidebarItem` directly inside your custom sidebar component using `NavContentBlueprint` (see the [app migration guide](https://backstage.io/docs/frontend-system/building-apps/migrating.md#app-root-sidebar)) or in `packages/app/src/components/Root/Root.tsx` on the legacy frontend system.
