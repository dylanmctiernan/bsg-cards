import { APIError, type CollectionConfig } from 'payload'
import { isAdmin, isAdminField, hasRole } from '../access/roles'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'roles'],
    // Only admins see the Users collection in the nav. Editors (Donna) still
    // reach their own account via the account menu to change their password.
    hidden: ({ user }) => !hasRole(user, 'admin'),
  },
  auth: {
    // Only send the session cookie over HTTPS in production; local dev is http.
    cookies: {
      secure: process.env.NODE_ENV === 'production',
    },
  },
  hooks: {
    beforeValidate: [
      ({ operation, req, context }) => {
        // Block account creation everywhere EXCEPT: the seed script (which sets
        // context.seedBootstrap) and an authenticated admin creating a user.
        // The /admin create-first-user flow runs with overrideAccess: true so
        // access rules alone can't stop it — but hooks still run, and here it
        // is neither a seed nor an admin, so it stays closed.
        if (operation === 'create' && !context.seedBootstrap && !hasRole(req.user, 'admin')) {
          throw new APIError('Account creation is disabled.', 403)
        }
      },
    ],
  },
  access: {
    // Admins manage users; editors cannot create, delete, or unlock anyone.
    create: isAdmin,
    delete: isAdmin,
    unlock: isAdmin,
    // Admins see/edit everyone; everyone else only their own account.
    read: ({ req: { user } }) =>
      hasRole(user, 'admin') ? true : user ? { id: { equals: user.id } } : false,
    update: ({ req: { user } }) =>
      hasRole(user, 'admin') ? true : user ? { id: { equals: user.id } } : false,
  },
  fields: [
    {
      name: 'roles',
      type: 'select',
      hasMany: true,
      required: true,
      defaultValue: ['editor'],
      saveToJWT: true,
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Editor', value: 'editor' },
      ],
      admin: {
        description: 'Admins manage everything; editors manage content only.',
      },
      // Only admins may set or change roles — an editor editing their own
      // account cannot escalate themselves.
      access: {
        create: isAdminField,
        update: isAdminField,
      },
    },
  ],
}
