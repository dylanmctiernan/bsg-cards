---
title: "Env-gated storage-s3 plugin causes schema drift (media.prefix column missing in prod)"
date: 2026-09-15
category: database-issues
module: payload-cms
problem_type: database_issue
component: database
symptoms:
  - "Production seed/query fails: error: column \"prefix\" does not exist (routine errorMissingColumn)"
  - "Query selecting media includes a \"prefix\" column that the production database's media table lacks"
  - "Works locally (S3 env unset) but breaks in production (S3 env set) — or vice versa depending on where migrations were generated"
root_cause: config_error
resolution_type: migration
severity: high
related_components:
  - tooling
tags:
  - payload-cms
  - storage-s3
  - migrations
  - schema-drift
  - postgres
  - alwaysinsertfields
  - environment-parity
---

# Env-gated storage-s3 plugin causes schema drift (media.prefix column missing in prod)

## Problem

The `@payloadcms/storage-s3` plugin was registered only when S3 env vars were present. That plugin adds a `prefix` field to the media collection's schema — so migrations generated locally (with S3 off) omitted the column, and production (with S3 on) then queried a `media.prefix` column that didn't exist.

## Symptoms

- Production seed/query throws:
  ```
  error: column "prefix" does not exist
  ...
  query: 'select "id", "alt", "prefix", ... from "media" ...'
  routine: 'errorMissingColumn'
  ```
- The generated SQL references `"prefix"` but the deployed `media` table has no such column.
- Environment-dependent: whichever environment the migrations were generated in (S3 off, locally) diverges from the one they run in (S3 on, prod).

## What Didn't Work

- **Treating it as a bad migration to hand-patch.** The migration wasn't wrong for the environment it was generated in — the real issue was that the schema *shape* changed based on an env var, so no single generated migration matched both environments.
- **Setting the S3 env vars locally just to regenerate.** That would make local match prod, but leaves the schema coupled to environment — the next contributor without S3 env regenerates a drifted migration again. The fix has to make the schema env-independent.

## Solution

Register the plugin **unconditionally** and use `alwaysInsertFields: true`, letting `enabled` gate only the storage adapter (not the schema). Then generate the migration once — it now includes the column in every environment (`src/payload.config.ts`):

```ts
const s3Enabled = Boolean(process.env.S3_BUCKET && process.env.S3_ENDPOINT)
const s3Prefix = process.env.S3_PREFIX || ''

// The plugin is ALWAYS registered (alwaysInsertFields keeps the schema —
// e.g. media.prefix — identical whether S3 is on or off, so migrations
// generated locally match production). `enabled` only toggles the adapter:
// off → uploads stay on local disk.
const storagePlugins = [
  s3Storage({
    enabled: s3Enabled,
    alwaysInsertFields: true,
    collections: { media: s3Prefix ? { prefix: s3Prefix } : true },
    // bucket, config, credentials … (unchanged; read from S3_* env)
  }),
]
```

Then add the migration for the now-always-present column:

```sh
pnpm payload migrate:create add_media_prefix
# → ALTER TABLE "media" ADD COLUMN "prefix" varchar DEFAULT '';
```

Verified against a fresh Postgres: migrate applies the `prefix` column, and admin/seed/queries work with S3 both on and off. `alwaysInsertFields: true` becomes the default in Payload v4 (forward-looking; confirm against your installed version), so this also aligns with the framework's direction.

### Data-integrity caveat: the `DEFAULT ''` backfill

`ADD COLUMN "prefix" varchar DEFAULT ''` gives **every pre-existing media row an empty prefix**, while new uploads get the configured `S3_PREFIX` (e.g. `"bsg-cards"`). Payload uses `prefix` to build the S3 object key when serving a file, so if the table already had rows whose objects live under a prefix path, the empty backfill points them at the bucket root → silent 404s / broken media (no hard error).

This was safe in *this* deploy only because the production `media` table was empty at migrate time (fresh DB, seeded afterward). For any table with pre-existing prefixed media, backfill explicitly before/with the migration:

```sql
UPDATE media SET prefix = 'bsg-cards' WHERE prefix = '';  -- only if those objects really live under that prefix
```

(The `ADD COLUMN … DEFAULT '<constant>'` itself is metadata-only in modern Postgres — no table rewrite or long lock. The gap is purely the backfill *value*.)

Note: this always-registration also introduced the S3 client component `S3ClientUploadHandler` into the admin, which required regenerating the importMap — see the related doc.

## Why This Works

Conditional plugin registration made the database schema a function of runtime environment: the field set depended on whether an env var was set at *build/migrate* time. Migrations are a snapshot of the schema at generation time, so generating them in one environment and running them in another guarantees drift. Registering the plugin unconditionally with `alwaysInsertFields: true` decouples the schema (always includes `prefix`) from the adapter behavior (`enabled` decides disk vs. S3 at runtime). The schema is now identical everywhere, so one migration is correct in all environments.

## Prevention

1. **Never let schema shape depend on an environment variable.** Plugins/config that add fields must be registered the same way in every environment; gate only *behavior* (adapters, credentials), never the field set. For `@payloadcms/storage-s3`, that means always-register + `alwaysInsertFields: true` + `enabled` for the on/off switch.
2. **Generate migrations in a canonical, env-neutral setup** and treat them as the single source of truth committed to the repo.
3. **Verify migrations against a fresh database in a production-like config before deploying** (`createdb && pnpm payload migrate`), not just against your long-lived dev DB where the column may already exist from an earlier schema-push.
4. **When adding a storage/field-contributing plugin, check whether it adds admin UI components too** and regenerate the importMap (`pnpm generate:importmap`).
5. **Backfill new NOT-defaulting-to-real-value columns deliberately.** A `DEFAULT ''`/`DEFAULT NULL` ADD COLUMN silently gives existing rows a value that may be semantically wrong (here, an empty S3 prefix → wrong object key). Decide what pre-existing rows should hold and write the `UPDATE` — don't let the column default stand in for a backfill.
6. **Know the migration isn't idempotent.** The generated `ADD COLUMN` has no `IF NOT EXISTS`; on a long-lived dev DB where the column already arrived via dev schema-push, `pnpm payload migrate` fails with "column already exists." And the `DOWN` (`DROP COLUMN`) discards all prefix values — a down+up round-trip does not restore them.

## Related Issues

- [[payload-admin-blank-production-react-19-3]] — the importMap regeneration required by this always-registration change (the S3 client upload handler).
