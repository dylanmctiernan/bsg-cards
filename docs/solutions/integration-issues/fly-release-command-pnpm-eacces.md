---
title: "Fly release_command fails with EACCES from pnpm verify-deps-before-run"
date: 2026-09-15
category: integration-issues
module: deployment
problem_type: integration_issue
component: tooling
symptoms:
  - "Fly deploy aborts: release_command failed running on machine ... with exit code 1"
  - "[EACCES] EACCES: permission denied, open '/app/_tmp_657_...'"
  - "[ERROR] Command failed with exit code 243: pnpm install --prod  (unexpected — the release_command is 'pnpm payload migrate', not an install)"
  - "Only fails in the deployed container; the same command runs fine locally"
root_cause: config_error
resolution_type: config_change
severity: high
related_components:
  - development_workflow
tags:
  - fly-io
  - pnpm
  - docker
  - eacces
  - deployment
  - release-command
  - non-root
---

# Fly release_command fails with EACCES from pnpm verify-deps-before-run

## Problem

The Fly.io `release_command` (`pnpm payload migrate`) failed the deploy with an `EACCES` error, because pnpm 11's pre-run dependency check saw the pruned production `node_modules` as out of sync, tried to auto-run `pnpm install --prod`, and could not write to the root-owned `/app` as the image's non-root user.

## Symptoms

- `fly deploy` (or the GitHub Actions deploy) aborts: `Error release_command failed running on machine ... exit code 1` → `✖ Failed`.
- The release machine log shows:
  ```
  [EACCES] EACCES: permission denied, open '/app/_tmp_657_0ee2642f5a2f84e86d2e10b978c65e88'
  [ERROR] Command failed with exit code 243: pnpm install --prod
  ```
- Surprising detail: the `release_command` is `pnpm payload migrate`, yet the failure is `pnpm install --prod` — pnpm invoked an install nobody asked for.
- Reproduces only in the deployed container (non-root user, root-owned `/app`, pruned prod deps). Locally, `pnpm payload migrate` runs fine (full deps, writable cwd, run as your own user).

## What Didn't Work

- **Assuming the deploy token / CI auth was wrong.** The GitHub Action authenticated fine; the failure was inside the release step, not auth.
- **Assuming migrations themselves failed.** The migration never ran — pnpm bailed out during its pre-run dependency verification, before invoking `payload`.
- **Assuming earlier manual `fly deploy`s "proved" the release command worked.** They had reused an already-migrated DB and hadn't tripped the check the same way; the clean CI run surfaced the latent problem. Manual success is not proof a release step is robust.

## Solution

**Don't route the command through pnpm at all — invoke the binary directly** so the pre-run check never runs (`fly.toml`):

```toml
[deploy]
  # NOT `pnpm payload migrate` — the binary directly, so pnpm's pre-run dep
  # check never fires. NODE_OPTIONS is already set in the image env.
  release_command = 'node_modules/.bin/payload migrate'
```

**What did NOT reliably work:** setting `verify-deps-before-run=false` in `.npmrc`. It appeared to fix it once (one green CI deploy) but the check fired again on the next deploy with the identical image — the flag did not deterministically suppress pnpm's `runDepsStatusCheck` on the release machine. Manual/one-off success is not proof; only bypassing pnpm was deterministic. (Keeping the `.npmrc` flag is harmless defense-in-depth, but the binary invocation is the actual fix.)

Apply the same pattern to any other pnpm-invoked container command that hits this — e.g. seeding: `node_modules/.bin/payload` … or run the seed script with `node`/`tsx` directly rather than `pnpm seed`.

Verified: deploying via CI ran `node_modules/.bin/payload migrate` on the release machine, machines rolled, and the live site + admin stayed healthy.

## Why This Works

pnpm 10+ added `verify-deps-before-run`, which checks that `node_modules` matches the lockfile before running a script/command and can auto-install to "fix" a mismatch. The production image is built with `pnpm install --prod` (prod deps only), so its `node_modules` deliberately does **not** match the full lockfile — pnpm reads that as drift and tries to install. In a hardened image (non-root user, root-owned `/app`) that write fails with `EACCES`. Setting `verify-deps-before-run=false` tells pnpm to trust the installed state and just run the command. That is correct here precisely because the image is built with exactly the deps it needs — the "drift" is intentional pruning, not a real inconsistency.

## Prevention

1. **Invoke binaries directly over `pnpm <cmd>` in containers** (`node_modules/.bin/next start`, `node_modules/.bin/payload migrate`). This is the deterministic fix — it sidesteps pnpm's pre-run machinery and any implicit install entirely. Do this for the release command, the runtime CMD, and any one-off container commands (seeds, scripts).
2. **Don't rely on `verify-deps-before-run=false` alone.** In this case the `.npmrc` flag did not reliably suppress the check on the Fly release machine (it worked once, then failed on an identical image). Treat it as defense-in-depth, not the fix.
3. **Let CI run the deploy at least once, twice ideally, before trusting it.** Manual `fly deploy` from a dev machine — and even a single green CI run — can mask an intermittent container-only failure (permissions, pruned deps, uid). This bug passed one CI deploy before failing the next with the same image.
4. **Match the runtime user to filesystem ownership** — if the image runs as a non-root uid, ensure any path a runtime command might write to (cwd, temp, caches) is writable by that uid, or point those writes elsewhere.

## Related Issues

- [[payload-admin-blank-production-react-19-3]] — another production-only failure (invisible in dev / local) fixed in the same deploy hardening session.
