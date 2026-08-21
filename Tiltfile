# Tiltfile — local dev loop for bsg-cards on a LOCAL k8s cluster (kind / docker-desktop / rancher).
#
#   tilt up      → builds the dev image, deploys Postgres + app into the
#                  bsg-cards-dev namespace, port-forwards http://localhost:3000,
#                  and hot-reloads on every source save.
#
# This is for DEVELOPMENT ONLY. Production deploys go through Dagger (see DEPLOY.md);
# the guard below refuses to run against the LKE prod cluster.

context = k8s_context()
if 'lke' in context or 'linode' in context or context == 'apps-production':
    fail("Refusing to run Tilt against '%s' — that looks like prod. Tilt is for local dev; "
         "prod deploys go through `dagger call ship`. Switch to your kind context first." % context)

# Namespace + throwaway Postgres + dev Secret + app Deployment/Service.
k8s_yaml('k8s/dev/dev.yaml')

# Dev image: Next.js/Payload in dev mode. live_update syncs source into the running
# container so most edits hot-reload without a rebuild.
docker_build(
    'bsg-cards-dev',
    context='.',
    dockerfile='Dockerfile.dev',
    live_update=[
        sync('src', '/app/src'),
        sync('public', '/app/public'),
        sync('next.config.ts', '/app/next.config.ts'),
        # Dep changes need a reinstall (and a container restart, which Tilt does).
        run('pnpm install', trigger=['package.json', 'pnpm-lock.yaml']),
    ],
)

k8s_resource('postgres', labels=['db'])
k8s_resource(
    'bsg-cards',
    port_forwards='3000:3000',
    resource_deps=['postgres'],
    labels=['app'],
)

# Manual button in the Tilt UI: load the design's seed content (10 cards, 3
# locations, settings) into the dev DB. Trigger it after the app is up.
local_resource(
    'seed (design content)',
    cmd='kubectl -n bsg-cards-dev exec deploy/bsg-cards -- pnpm seed',
    resource_deps=['bsg-cards'],
    auto_init=False,
    labels=['app'],
)
