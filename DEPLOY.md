# Deploying BsG Cards to Fly.io

The app ships as a single Docker image (see `Dockerfile`) that serves the site,
runs migrations, and seeds content. Postgres and an S3-compatible bucket are
provisioned separately — the app only sees connection strings.

## One-time setup

```sh
fly apps create softbricks-apps-bsg-cards

# Secrets — the app reads these at runtime:
fly secrets set \
  DATABASE_URL='postgres://USER:PASS@HOST:5432/DBNAME' \
  PAYLOAD_SECRET="$(openssl rand -hex 32)" \
  S3_BUCKET='...' \
  S3_ENDPOINT='https://...' \
  S3_ACCESS_KEY_ID='...' \
  S3_SECRET_ACCESS_KEY='...' \
  SERVER_URL='https://softbricks-apps-bsg-cards.fly.dev' \
  ADMIN_EMAIL='donna@example.com' \
  ADMIN_PASSWORD='a-long-random-password'
```

`SERVER_URL` is the public origin (update it when a custom domain lands) —
it pins Payload's CSRF allowlist and generated URLs.

`ADMIN_EMAIL`/`ADMIN_PASSWORD` are read by the seed to create the admin
account (account creation is disabled everywhere else, including the /admin
first-user screen — the seed is the only path). After seeding: **log in at
`/admin` and change the password** (unsetting the secret does not rotate it),
then remove them: `fly secrets unset ADMIN_EMAIL ADMIN_PASSWORD`.

Optional env (set alongside the secrets if needed):

| Var | Default | Notes |
| --- | --- | --- |
| `S3_REGION` | `us-east-1` | Whatever your provider expects |
| `S3_FORCE_PATH_STYLE` | `true` | Set `'false'` for AWS S3 / R2 / Tigris |
| `S3_PREFIX` | _(none)_ | Key prefix inside the bucket, e.g. `prod/bsg-cards` |
| `DB_POOL_MAX` | `10` | Postgres pool cap |

Media falls back to local disk when `S3_BUCKET`/`S3_ENDPOINT` are unset —
fine locally, but Fly machine disks are ephemeral, so prod needs the bucket.

## Deploy

```sh
fly deploy
```

Migrations run automatically via the `release_command` in `fly.toml` before
the new version takes traffic.

## Seed content (first deploy only)

```sh
fly ssh console -C "pnpm seed"
```

Creates the admin user (from `ADMIN_EMAIL`/`ADMIN_PASSWORD`) and the 10 cards,
locations, and site settings. **Run this immediately after the first deploy** —
until a user exists, `/admin` offers a create-first-user screen to anyone who
finds it. Destructive — it clears existing content, so never run it against a
database Donna has edited.

## Day-2

```sh
fly logs            # tail the app
fly status          # machines + health checks
fly ssh console     # shell inside the machine
```

Known gap before real launch: the contact form stores notes in the CMS but
sends no email (no email adapter configured).
