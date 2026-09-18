# syntax=docker/dockerfile:1

# Production image for the BsG Cards Payload + Next.js app.
# Debian slim (not alpine) so sharp's prebuilt binaries install cleanly.
# The runner keeps src + production node_modules so the same image can serve
# the app (`next start`), run migrations (`pnpm payload migrate` — Fly's
# release_command), and seed content (`pnpm seed`). See fly.toml and DEPLOY.md.

FROM node:24-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV NEXT_TELEMETRY_DISABLED=1
# Install pnpm globally (instead of corepack) so it needs no per-user cache
# download at runtime under the unprivileged user.
RUN npm install -g pnpm@11 && npm cache clean --force
WORKDIR /app

# ---- deps: full install (build needs devDependencies) ----
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  pnpm install --frozen-lockfile

# ---- prod-deps: runtime-only node_modules for the final image ----
FROM base AS prod-deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  pnpm install --prod --frozen-lockfile

# ---- builder ----
FROM base AS builder
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm run build

# ---- runner ----
FROM base AS runner
ENV NODE_ENV=production
ENV NODE_OPTIONS=--no-deprecation
ENV PORT=3000
ENV HOME=/home/nextjs

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs --create-home nextjs

# Everything needed to serve AND to run the Payload CLI (migrations / seed).
COPY --from=prod-deps --chown=nextjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --chown=nextjs:nodejs public ./public
COPY --chown=nextjs:nodejs src ./src
COPY --chown=nextjs:nodejs seed ./seed
COPY --chown=nextjs:nodejs scripts ./scripts
COPY --chown=nextjs:nodejs package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc next.config.ts tsconfig.json ./

USER nextjs
EXPOSE 3000

# Serve directly (no pnpm wrapper as PID 1 → clean signal handling).
# Migrations run separately via fly.toml's release_command.
CMD ["node_modules/.bin/next", "start"]
