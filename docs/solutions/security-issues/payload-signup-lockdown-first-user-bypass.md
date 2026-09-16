---
title: "Payload CMS signup lockdown — create-first-user screen bypasses access control"
date: 2026-09-15
category: security-issues
module: payload-cms
problem_type: security_issue
component: authentication
symptoms:
  - "Fresh production database: /admin offers a create-first-user screen to whoever visits it first"
  - "Users collection was template-default (auth: true, no access config), so any logged-in user could create more users via POST /api/users"
  - "Locking Users down with create: () => false still does NOT block the first-user screen — registerFirstUser runs with overrideAccess: true"
  - "Forgot-password reset tokens only log to the server console (no email adapter configured)"
root_cause: missing_permission
resolution_type: code_fix
severity: high
related_components:
  - development_workflow
tags:
  - payload-cms
  - authentication
  - access-control
  - disable-signups
  - first-user
  - seed
  - production-hardening
  - fly-io
---

# Payload CMS signup lockdown — create-first-user screen bypasses access control

## Problem

The bsg-cards Payload CMS admin was running the untouched starter `Users` collection (`auth: true`, no access control) heading into a first production deploy on Fly.io. A pre-launch audit asked: are signups possible, and is Payload's auth production-ready?

## Symptoms

- On a fresh production database (zero users), `/admin` presents Payload's **create-first-user screen to whoever visits first** — an attacker who finds the URL before the owner claims the site becomes its admin.
- With the default access control, **any authenticated user can create additional users** via `POST /api/users` or the admin UI — no role separation, no signup switch.
- The seed script created cards, locations, and settings but **no user**, so the zero-user window stayed open until someone manually completed the first-user screen.
- No email adapter is configured, so "forgot password" silently logs its reset token to the server console instead of sending mail (accepted for now; noted as a pre-launch gap).

## What Didn't Work

- **Assuming access control could close the first-user hole.** The obvious fix — `create: () => false` on the Users collection — does *not* block the create-first-user flow. Verified in the installed package (`node_modules/payload/dist/auth/operations/registerFirstUser.js`): the operation calls `payload.create` with `overrideAccess: true` (line 40), so it bypasses all collection access rules by design. The only thing that neutralizes the screen is the operation's own guard: it refuses once **any** user exists.
- **Assuming Payload had "open signups" that needed disabling.** Inspection of `node_modules/payload/dist/auth/defaultAccess.js` showed every operation already defaults to `({ req: { user } }) => Boolean(user)` — anonymous account creation was never possible. The real gaps were the first-user window and authenticated-user-creates-user.
- **Trusting memory for security-relevant defaults.** Rather than assuming, defaults were read from `node_modules/payload/dist/collections/config/defaults.js`: `maxLoginAttempts: 5`, `lockTime: 600000` (10-minute lockout) are on by default; cookie `secure` defaults to **false** unless `sameSite: 'None'` (`dist/auth/cookies.js`).
- **Deferring hardening to a future SSO build-out.** (session history) The August 2026 build session actually *observed* the create-first-user screen during local dev but never flagged it as a production exposure — the then-planned platform auth (Rauthy OIDC + `disableLocalStrategy: true`) would have closed it incidentally. When deploy plans changed to a simpler Fly.io setup, that implicit protection silently evaporated. A hole that's only closed as a side effect of unshipped infrastructure is not closed.

## Solution

Three coordinated changes — access lockdown, seed-time admin bootstrap, and an operational runbook rule.

**1. `src/collections/Users.ts` — lock down the auth collection:**

```ts
export const Users: CollectionConfig = {
  slug: 'users',
  admin: { useAsTitle: 'email' },
  auth: {
    // Only send the session cookie over HTTPS in production; local dev is http.
    cookies: { secure: process.env.NODE_ENV === 'production' },
  },
  access: {
    // Signups are fully disabled. Accounts are created by the seed script via
    // the Local API, which bypasses access control. NOTE: the /admin
    // "create first user" screen ALSO bypasses access control — it is only
    // neutralized by never leaving the database at zero users.
    create: () => false,
    delete: () => false,
    // Users can only see and edit their own account.
    read: ({ req: { user } }) => (user ? { id: { equals: user.id } } : false),
    update: ({ req: { user } }) => (user ? { id: { equals: user.id } } : false),
  },
  fields: [],
}
```

(Before: `auth: true` and no `access` block at all.)

**2. `src/seed.ts` — never leave the database at zero users:**

```ts
const { totalDocs: userCount } = await payload.count({ collection: 'users' })
if (userCount === 0) {
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD
  if (email && password) {
    await payload.create({ collection: 'users', data: { email, password } })
    console.log(`Created admin user ${email}`)
  } else if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'No users exist and ADMIN_EMAIL / ADMIN_PASSWORD are not set — stopping so the create-first-user screen is not left open to anyone. Set both and re-run the seed.',
    )
  } else {
    console.warn('⚠ No users exist — create one at /admin (or set ADMIN_EMAIL / ADMIN_PASSWORD).')
  }
}
```

This runs first in `seed()`, before content creation. The production throw makes it impossible to seed a live site while accidentally leaving the first-user screen open; dev keeps the friendly local flow.

**3. `DEPLOY.md` — operational flow:** set `ADMIN_EMAIL`/`ADMIN_PASSWORD` alongside the other Fly secrets, run `fly ssh console -C "pnpm seed"` **immediately after the first deploy** (the doc states why: until a user exists, `/admin` offers the first-user screen to anyone), then optionally `fly secrets unset ADMIN_EMAIL ADMIN_PASSWORD`.

**Verified defaults relied on (from the installed payload 3.89.0 package, not docs or memory):**

- Default access for every operation: `Boolean(req.user)` — anonymous requests are rejected out of the box.
- Brute-force lockout on by default: `maxLoginAttempts: 5`, `lockTime: 600000` ms.
- `registerFirstUser` → `overrideAccess: true`, and it refuses once a user exists.

## Why This Works

The root cause has two layers. First, the create-first-user flow is deliberately outside access control (it must be — no user exists yet to authorize), so **no access rule can close it**. Two defenses cover it: a `beforeValidate` hook that rejects unsanctioned creates even under `overrideAccess: true` (added after security review — see below), and the seed bootstrap plus production-mode throw ensuring the database never ships without its admin account. Second, once a user exists, `registerFirstUser` self-disables and everything else *is* governed by access control — where `create: () => false` and `delete: () => false` shut off account creation/deletion for everyone (API and admin UI alike), while the Local API's default `overrideAccess: true` keeps a deliberate, script-only escape hatch for legitimately adding a user later. Own-account query constraints on `read`/`update` mean even a compromised session can't enumerate or edit other accounts.

**Security-review findings and the follow-up hardening applied** (found by ce-security-sentinel review of the first iteration; all fixed and re-verified the same day):

- **The deploy→seed window was real and scriptable.** The "screen" is backed by a REST endpoint (`POST /api/users/first-register`), and unauthenticated `GET /api/users/init` reports whether any user exists — an attacker could poll and claim the site between first deploy and the manual seed run. **Fix — and the key insight of this whole doc: hooks DO run under `overrideAccess: true`, so unlike access rules a hook CAN structurally close `first-register`.** A `beforeValidate` hook on Users now rejects every create that doesn't carry a seed-context flag:

  ```ts
  hooks: {
    beforeValidate: [
      ({ operation, context }) => {
        if (operation === 'create' && !context.seedBootstrap) {
          throw new APIError('Account creation is disabled.', 403)
        }
      },
    ],
  },
  ```

  The seed passes `context: { seedBootstrap: true }` on its `payload.create`. Verified live: `first-register` returns "Account creation is disabled." **even on a zero-user database** — the race window no longer exists.
- **The seed had no lost-race detection.** It only bootstrapped when `userCount === 0`; if an attacker had won the race, seeding would silently proceed with the attacker as sole admin. Fix: when users exist but none matches `ADMIN_EMAIL`, the seed now throws ("inspect the users table before seeding") instead of proceeding. Verified live.
- **`unlock` access was left at default** (any authenticated user could clear another account's brute-force lockout via `POST /api/users/unlock`). Fixed with `unlock: () => false`; verified rejected even with a valid session.
- **No CSRF allowlist / `serverURL` was configured** — with an empty `csrf` list the auth cookie is accepted regardless of Origin, leaving `SameSite=Lax` as the only cross-site defense. Fixed: `serverURL`/`csrf` are now pinned to `process.env.SERVER_URL` when set (a Fly secret in prod).
- **`fly secrets unset ADMIN_EMAIL ADMIN_PASSWORD` does not rotate the password** — the env-supplied value remains the live credential. DEPLOY.md now instructs logging in and changing the password after first login.

## Prevention

Audit checklist for taking any Payload project to production:

1. **Kill the zero-user window**: make your seed/bootstrap create the admin account (from env) and fail hard in production if it can't. Never rely on "we'll visit /admin right after deploy."
2. **Don't assume access control covers auth flows**: `registerFirstUser` (and Local API calls generally) run with `overrideAccess: true`. Read the operation source in `node_modules/payload/dist/auth/operations/` when hardening.
3. **Lock the auth collection explicitly**: `create/delete: () => false` if accounts are provisioned by script; own-account query constraints for `read`/`update` — and don't forget the less obvious operations: `unlock` (and `admin`) also default to any-authenticated-user.
4. **Set `auth.cookies.secure` for production** — it defaults to false.
5. **Verify defaults in the installed package, not from memory** — e.g. `grep maxLoginAttempts node_modules/payload/dist/collections/config/defaults.js`.
6. **Wire an email adapter before handing off** — without one, forgot-password just logs tokens to the console.
7. **Don't let a hole stay open because future infrastructure will close it** — if the protection ships later, harden now and simplify later. (session history)
8. **Prove it live**: the verification used here — against a throwaway DB, run migrate + seed, then with the server running:
   - anonymous `POST /api/users` → `{"errors":[{"message":"You are not allowed to perform this action."}]}`
   - `POST /api/users/login` with the seeded admin → token returned
   - `POST /api/users` **with** that token → same rejection (signups closed even for authenticated users)
   - production-mode seed with no `ADMIN_EMAIL`/`ADMIN_PASSWORD` on an empty DB → throws and aborts
   - **and the headline test**: `POST /api/users/first-register` against a seeded DB → Forbidden (the endpoint this whole doc is about self-disabling).

## Related Issues

- `DEPLOY.md` (repo root) — the Fly.io runbook this feeds into. Note: migrations now run automatically via `fly.toml`'s `release_command` (see [[fly-release-command-pnpm-eacces]]); the manual `fly ssh console -C "pnpm seed"` step here is still required for the one-time admin/content seed.
- [[payload-storage-s3-schema-drift-media-prefix]] — also edits `src/payload.config.ts` (S3 plugin registration); this doc edits it for `serverURL`/`csrf`/cookie hardening. A future editor of that file should see both.
- Superseded direction: the platform-era plan (`~/Desktop/softbricks-platform-plan.md`, Aug 2026) had bsg-cards using SSO-only auth via Rauthy OIDC with `auth: { disableLocalStrategy: true }` and admin pre-provisioning in the IdP. (session history) That remains the right shape if the multi-app platform materializes — this doc's local-auth lockdown is the standalone-deployment equivalent.
- No GitHub issue tracker on this repo.
