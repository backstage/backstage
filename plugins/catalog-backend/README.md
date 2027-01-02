# Catalog Backend

This is the backend for the default Backstage [software catalog](http://backstage.io/docs/features/software-catalog/).
This provides an API for consumers such as the frontend [catalog plugin](https://github.com/backstage/backstage/tree/master/plugins/catalog).

It comes with a builtin database-backed implementation of the catalog that can
store and serve your catalog for you.

It can also act as a bridge to your existing catalog solutions, either ingesting
data to store in the database, or by effectively proxying calls to an
external catalog service.

## Installation

This `@backstage/plugin-catalog-backend` package comes installed by default in
any Backstage application created with `npx @backstage/create-app`, so
installation is not usually required.

To check if you already have the package, look under
`packages/backend/package.json`, in the `dependencies` block, for
`@backstage/plugin-catalog-backend`. The instructions below walk through
restoring the plugin, if you previously removed it.

### Install the package

```bash
# From your Backstage root directory
yarn --cwd packages/backend add @backstage/plugin-catalog-backend
```

Then add the plugin to your backend, typically in `packages/backend/src/index.ts`:

```ts
const backend = createBackend();
// ...
backend.add(import('@backstage/plugin-catalog-backend'));
```

#### Old backend system

In the old backend system there's a bit more wiring required. You'll need to
create a file called `packages/backend/src/plugins/catalog.ts` with contents
matching [catalog.ts in the create-app template](https://github.com/backstage/backstage/blob/ad9314d3a7e0405719ba93badf96e97adde8ef83/packages/create-app/templates/default-app/packages/backend/src/plugins/catalog.ts).

With the `catalog.ts` router setup in place, add the router to
`packages/backend/src/index.ts`:

```diff
+import catalog from './plugins/catalog';

async function main() {
  ...
  const createEnv = makeCreateEnv(config);

+  const catalogEnv = useHotMemoize(module, () => createEnv('catalog'));
  const scaffolderEnv = useHotMemoize(module, () => createEnv('scaffolder'));

  const apiRouter = Router();
+  apiRouter.use('/catalog', await catalog(catalogEnv));
  ...
  apiRouter.use(notFoundHandler());

```

### Adding catalog entities

At this point the `catalog-backend` is installed in your backend package, but
you will not have any catalog entities loaded. See [Catalog Configuration](https://backstage.io/docs/features/software-catalog/configuration)
for how to add locations, or copy the catalog locations from the [create-app template](https://github.com/backstage/backstage/blob/master/packages/create-app/templates/default-app/app-config.yaml.hbs)
to get up and running quickly.

## Migrating removed processors

`CodeOwnersProcessor` and `AnnotateScmSlugEntityProcessor` are no longer exported
by this package. Use the corresponding community modules to retain their behavior:

- `CodeOwnersProcessor`: [`@backstage-community/plugin-catalog-backend-module-codeowners`](https://github.com/backstage/community-plugins/tree/main/workspaces/catalog/plugins/catalog-backend-module-codeowners)
- `AnnotateScmSlugEntityProcessor`: [`@backstage-community/plugin-catalog-backend-module-annotate-scm-slug`](https://github.com/backstage/community-plugins/tree/main/workspaces/catalog/plugins/catalog-backend-module-annotate-scm-slug)

Install the module you need in your backend package and register it with
`backend.add(import('<module-package>'))`. Remove your custom registration of the
old processor to avoid registering it twice. If you need to configure a processor
explicitly, follow the replacement module's documentation.

## Upgrading large installations

Internal publication bookkeeping adds a nullable generation column without
rewriting existing entities. PostgreSQL builds its index concurrently, but still
scans the entire catalog table, even when every generation is null.

The metadata transaction has a five-second lock-wait timeout. If it expires,
startup fails and must retry; repeated failures can cause deployment restart
loops. The concurrent index phase has no imposed timeout and can wait on long
transactions elsewhere in the database, including other plugins using separate
schemas. It may exceed deployment startup deadlines.

Large installations can prepare the column and index out of band before
starting the upgraded service. Use the catalog plugin's schema, inspect for an
existing or invalid index first, and run these commands outside a transaction:

```sql
ALTER TABLE final_entities ADD COLUMN IF NOT EXISTS generation bigint;
CREATE INDEX CONCURRENTLY final_entities_generation_idx
  ON final_entities (generation) INCLUDE (entity_ref)
  WHERE generation IS NOT NULL;
```

The migration preserves an existing valid index and repairs an invalid one left
by an interrupted build. Reruns do not reset the generation counter. Reversing
the migration discards this bookkeeping, not entity or search contents.

This does not expose a change-feed API. Deleted entities are kept as internal
tombstones, so their deletion also gets a generation. On PostgreSQL,
generations are assigned by a database trigger, so writes from older instances
during a rolling upgrade are tracked too. On SQLite and MySQL, older instances
can overwrite content while retaining a previously assigned generation. A
non-null generation is therefore not proof of complete change tracking. Any
future feed needs an explicit rollout activation boundary and initial
synchronization strategy.

On MySQL, the upgrade creates a database trigger. If binary logging is
enabled, which is the default on Amazon RDS and Aurora with backups, MySQL
only lets users with the `SUPER` privilege create triggers. Unless the catalog's
database user has that privilege, set `log_bin_trust_function_creators=1` on
the server, for example in the RDS DB parameter group, before upgrading.
Otherwise startup fails with an error that explains this, and succeeds on a
retry once the setting is in place.

On PostgreSQL, new stitch requests and entity deletions can interrupt running
retries. During a rolling upgrade, an older instance may still publish the
result of an interrupted retry, leaving stale data visible until the next
stitch request. To avoid this risk, you can stop older catalog instances
before running the migrations.

During a rolling upgrade, older instances can delay some catalog changes:

- An older instance can handle an entity's deletion without removing it from
  the catalog. A background check finds such entities and removes them,
  logging a warning for each one. Outside of an upgrade, that warning
  points to a bug or to manual changes to the database.
- An older instance cannot publish updates to an entity that was deleted and
  created again after the upgrade. Its attempts fail and are retried, so the
  update is published once an upgraded instance picks it up.

Instances running an older version refuse to start once the upgrade's
database migrations have run, unless `database.migrations.skip` is set. Once
the last older instance stops, no new delays arise. Delays that already
happened clear over time. A deletion is repaired within one scheduling
interval of the background check, currently 10 minutes, plus the time it takes
to stitch the entity. Updates clear at the pace of the retries. Each background
check reads every entity's database row once, which takes under a second on a
catalog of about 800,000 entities with a warm database cache. To avoid
these delays entirely, stop all older catalog instances before the upgraded
version runs its migrations. If you skip migrations, you must do this yourself.

## Development

### Catalog architecture

The catalog processes each source's candidates independently. Stitching picks
one winner per entity reference. See [Catalog ownership, processing, and publication](src/database/README.md)
for why processing doesn't follow the winner, how removal differs from
orphaning, and which identity to use when reading or deleting an entity.

### Running locally

This backend plugin can be started in a standalone mode from directly in this
package with `yarn start`. However, it will have limited functionality and that
process is most convenient when developing the catalog backend plugin itself.

To evaluate the catalog and have a greater amount of functionality available,
run the entire Backstage example application from the root folder:

```bash
# in one terminal window, run this from from the very root of the Backstage project
cd packages/backend
yarn start
```

This will launch both frontend and backend in the same window, populated with
some example entities.

## Links

- [catalog](https://github.com/backstage/backstage/tree/master/plugins/catalog)
  is the frontend interface for this plugin.
