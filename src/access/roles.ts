import type { Access, FieldAccess } from 'payload'
import type { User } from '../payload-types'

/**
 * Role-based access control.
 *
 * Two roles: `admin` (full access, incl. user/role management) and `editor`
 * (content only — Donna). Roles are stored on the user and baked into the JWT
 * (`saveToJWT`), so these checks need no database lookup.
 */

const rolesOf = (user: unknown): string[] => {
  const u = user as User | null
  return Array.isArray(u?.roles) ? (u!.roles as string[]) : []
}

export const hasRole = (user: unknown, role: 'admin' | 'editor'): boolean =>
  rolesOf(user).includes(role)

/** Only admins. */
export const isAdmin: Access = ({ req: { user } }) => hasRole(user, 'admin')

/** Any logged-in user with a role (admin or editor) — the content editors. */
export const isEditorOrAdmin: Access = ({ req: { user } }) =>
  hasRole(user, 'admin') || hasRole(user, 'editor')

/** Field-level admin check (field access returns a boolean only). */
export const isAdminField: FieldAccess = ({ req: { user } }) => hasRole(user, 'admin')
