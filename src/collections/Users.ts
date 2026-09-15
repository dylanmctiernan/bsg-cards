import { APIError, type CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: {
    // Only send the session cookie over HTTPS in production; local dev is http.
    cookies: {
      secure: process.env.NODE_ENV === 'production',
    },
  },
  hooks: {
    beforeValidate: [
      ({ operation, context }) => {
        // Structurally close ALL account creation, including the /admin
        // create-first-user flow (POST /api/users/first-register), which runs
        // with overrideAccess: true and therefore ignores the access rules
        // below — but hooks still run. The seed script is the only sanctioned
        // path to create an account; it sets this context flag.
        if (operation === 'create' && !context.seedBootstrap) {
          throw new APIError('Account creation is disabled.', 403)
        }
      },
    ],
  },
  access: {
    // Signups are fully disabled (belt: these rules; suspenders: the
    // beforeValidate hook above, which also covers overrideAccess paths).
    create: () => false,
    delete: () => false,
    // Not left at the any-authenticated-user default: nobody clears another
    // account's brute-force lockout via POST /api/users/unlock.
    unlock: () => false,
    // Users can only see and edit their own account.
    read: ({ req: { user } }) => (user ? { id: { equals: user.id } } : false),
    update: ({ req: { user } }) => (user ? { id: { equals: user.id } } : false),
  },
  fields: [
    // Email added by default
  ],
}
