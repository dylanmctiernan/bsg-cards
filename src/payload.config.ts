import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Cards } from './collections/Cards'
import { Locations } from './collections/Locations'
import { Submissions } from './collections/Submissions'
import { SiteSettings } from './globals/SiteSettings'
import { HeroFan } from './globals/HeroFan'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// In production, media is stored in an S3-compatible bucket (MinIO / R2 / AWS S3)
// so uploads survive container restarts and scale across replicas. When these env
// vars are absent (e.g. local dev), Payload falls back to on-disk storage.
const s3Enabled = Boolean(process.env.S3_BUCKET && process.env.S3_ENDPOINT)

// This app shares the org-level bucket (e.g. softbricks-apps-prod) with other
// apps, so its media lives under a per-app prefix (e.g. "bsg-cards").
const s3Prefix = process.env.S3_PREFIX || ''

// The plugin is ALWAYS registered (alwaysInsertFields keeps the schema —
// e.g. media.prefix — identical whether S3 is on or off, so migrations
// generated locally match production). `enabled` only toggles the adapter:
// off → uploads stay on local disk.
const storagePlugins = [
  s3Storage({
    enabled: s3Enabled,
    alwaysInsertFields: true,
    collections: {
      media: s3Prefix ? { prefix: s3Prefix } : true,
    },
    bucket: process.env.S3_BUCKET || '',
    config: {
      endpoint: process.env.S3_ENDPOINT,
      region: process.env.S3_REGION || 'us-east-1',
      // Path-style is required by MinIO and most self-hosted S3 gateways.
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== 'false',
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
      },
    },
  }),
]

export default buildConfig({
  // When the public origin is known (prod), pin CSRF checks and generated URLs
  // to it — with an empty csrf list the auth cookie is accepted from any
  // Origin, leaving SameSite=Lax as the only cross-site defense.
  serverURL: process.env.SERVER_URL,
  csrf: process.env.SERVER_URL ? [process.env.SERVER_URL] : undefined,
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media, Cards, Locations, Submissions],
  globals: [SiteSettings, HeroFan],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
      // Cap connections so many apps sharing one Postgres cluster don't exhaust
      // max_connections. Raise per-app via env; front with pgbouncer if it grows.
      max: Number(process.env.DB_POOL_MAX || 10),
    },
    // Run generated SQL migrations in production instead of dev schema-push.
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  sharp,
  plugins: [...storagePlugins],
})
