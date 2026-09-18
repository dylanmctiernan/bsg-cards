/**
 * Create a Payload user with a role, idempotently. Used to provision accounts
 * without the destructive `pnpm seed` (which clears content).
 *
 *   USER_EMAIL=donna@example.com USER_PASSWORD='…' USER_ROLES=editor \
 *     node_modules/.bin/payload run scripts/create-user.ts
 *
 * USER_ROLES is a comma-separated list (default: editor). Passes the
 * seedBootstrap context flag so the Users beforeValidate hook allows creation.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const run = async () => {
  const email = process.env.USER_EMAIL
  const password = process.env.USER_PASSWORD
  const roles = (process.env.USER_ROLES || 'editor')
    .split(',')
    .map((r) => r.trim())
    .filter(Boolean) as ('admin' | 'editor')[]

  if (!email || !password) {
    throw new Error('Set USER_EMAIL and USER_PASSWORD.')
  }

  const payload = await getPayload({ config: await config })

  const { totalDocs } = await payload.count({
    collection: 'users',
    where: { email: { equals: email } },
  })
  if (totalDocs > 0) {
    console.log(`User ${email} already exists — leaving unchanged.`)
    process.exit(0)
  }

  await payload.create({
    collection: 'users',
    data: { email, password, roles },
    context: { seedBootstrap: true },
  })
  console.log(`Created user ${email} with roles: ${roles.join(', ')}`)
  process.exit(0)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
