# Deploying BsG Cards

## Architecture

```
Visitors
   │  (HTTPS, TLS terminated at edge)
   ▼
Bunny DNS ──► Bunny CDN pull zone ──► LKE origin (ingress-nginx → NodeBalancer, HTTP)
                                          │
                                          ▼
                                    Service ─► Pods (Payload + Next.js)
                                          │
                        ┌─────────────────┼─────────────────┐
                        ▼                                    ▼
                  Postgres (Toronto)              S3 media (Tigris or Linode OSt)
```

- **Bunny** fronts DNS, CDN caching, and TLS — so there is **no cert-manager / Let's Encrypt** in the cluster. The cluster exposes a plain-HTTP origin that Bunny pulls from.
- **Migrations** run automatically on every rollout via the Deployment's `migrate` initContainer.
- **Build + deploy** is a Dagger pipeline (`.dagger/`) that cross-builds `linux/amd64` from an arm64 Mac.

## Prerequisites (one-time)

1. **Two org-level Linode Object Storage buckets** (region `us-ord`, nearest to Toronto), plus an access key:
   - `softbricks-apps` — all app data, every env, keyed by `S3_PREFIX = <env>/<app>` (prod = `prod/bsg-cards`, a PR preview = `preview/pr-123/bsg-cards`). Add a lifecycle rule expiring `preview/*` to auto-clean previews.
   - `softbricks-infra` — infra (env-less); the registry stores layers under `registry/`.
2. **LKE kubeconfig** locally:
   ```bash
   linode-cli lke kubeconfig-view <cluster-id> | base64 -d > lke-kubeconfig.yaml
   export KUBECONFIG=$PWD/lke-kubeconfig.yaml
   kubectl get nodes   # confirm access
   ```
3. **ingress-nginx** (creates the Linode NodeBalancer — the origin Bunny pulls from AND the ingress the registry uses):
   ```bash
   kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.11.3/deploy/static/provider/cloud/deploy.yaml
   kubectl -n ingress-nginx get svc ingress-nginx-controller   # note the EXTERNAL-IP (NodeBalancer)
   ```
4. **cert-manager** (TLS for the self-hosted registry only — the app uses Bunny):
   ```bash
   kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.16.2/cert-manager.yaml
   # edit the email in k8s/cluster-issuer.yaml, then:
   kubectl apply -f k8s/cluster-issuer.yaml
   ```

## Self-hosted registry (no GitHub)

Point `registry.<domain>` DNS at the NodeBalancer, then:

```bash
# S3 creds + http secret for the registry
cp k8s/registry-secret.example.yaml k8s/registry-secret.yaml   # edit values
kubectl apply -f k8s/registry.yaml            # creates the 'registry' namespace
kubectl apply -f k8s/registry-secret.yaml

# htpasswd creds (these double as the Dagger push creds)
htpasswd -Bbn push 'a-strong-password' > htpasswd
kubectl -n registry create secret generic registry-htpasswd --from-file=htpasswd=./htpasswd

kubectl -n registry rollout status deploy/registry
# wait for the TLS cert:  kubectl -n registry get certificate
```

Then let the app pull from it:

```bash
kubectl -n bsg-cards create secret docker-registry regcred \
  --docker-server=registry.<domain> --docker-username=push \
  --docker-password='a-strong-password'
```

## 1. Secret

```bash
cp k8s/secret.example.yaml k8s/secret.yaml
# edit: DATABASE_URL, PAYLOAD_SECRET (openssl rand -hex 32), S3_* (pick a provider block)
kubectl apply -f k8s/bsg-cards.yaml   # creates the namespace first…
kubectl apply -f k8s/secret.yaml      # …then the secret into it
```

(If you don't have managed Postgres, `kubectl apply -f k8s/postgres.optional.yaml` and point `DATABASE_URL` at the in-cluster service.)

## 2. Build, push, and roll out — with Dagger

```bash
export REG=registry.<domain>/bsg-cards        # your self-hosted registry path
export REGISTRY_TOKEN='a-strong-password'      # the htpasswd 'push' password

# Build + push (cross-compiles linux/amd64), prints a digest-pinned ref:
dagger call publish \
  --source=. \
  --address=$REG:latest \
  --username=push \
  --password=env://REGISTRY_TOKEN

# Roll that image out to the cluster:
dagger call deploy \
  --manifests=./k8s \
  --image=$REG@sha256:<digest-from-publish> \
  --kubeconfig=file://./lke-kubeconfig.yaml
```

Or do it in one shot:

```bash
dagger call ship \
  --source=. \
  --address=$REG:latest \
  --username=push \
  --password=env://REGISTRY_TOKEN \
  --kubeconfig=file://./lke-kubeconfig.yaml
```

`deploy` substitutes the image into `k8s/bsg-cards.yaml`, applies it, and waits for the rollout. The `migrate` initContainer applies any pending DB migrations before the new pods serve.

## 3. First admin user

Payload has no users yet. Before Bunny/DNS is live, reach the origin directly:

```bash
kubectl -n bsg-cards port-forward deploy/bsg-cards 3000:3000
# open http://localhost:3000/admin and create the admin account
```

## 4. Seed starter content (fresh site only)

Loads the 10 design cards, 3 locations, highlights, and copy. **Clears existing
cards/locations/media first — run once.** Point the Job's image at your pushed ref, then:

```bash
kubectl apply -f k8s/seed-job.yaml
kubectl -n bsg-cards logs -f job/bsg-cards-seed
kubectl -n bsg-cards delete job bsg-cards-seed
```

## 5. Bunny (DNS + CDN + TLS)

1. **Pull Zone** — Origin URL = your NodeBalancer IP/host (HTTP). Enable "Forward host header".
2. **Custom hostname** — add your domain; Bunny issues the TLS cert automatically.
3. **DNS** (Bunny DNS) — CNAME your domain to the pull zone hostname (`<zone>.b-cdn.net`).
4. **Cache rules** (important — this app is dynamic):
   - **Bypass cache**: `/admin*`, `/api/*`, and all non-GET methods.
   - **Cache hard**: `/_next/static/*` (immutable, long TTL).
   - Elsewhere, honor origin `Cache-Control` (Payload/Next send `no-store` for dynamic routes).
5. **Lock the origin** — Linode Cloud Firewall on the NodeBalancer allowing only Bunny's published IP ranges, so no one bypasses the CDN.

## Environment variables

| Var | Required | Notes |
|-----|----------|-------|
| `DATABASE_URL` | yes | Postgres connection string |
| `PAYLOAD_SECRET` | yes | `openssl rand -hex 32` |
| `S3_BUCKET` | for durable media | shared bucket, e.g. `softbricks-apps-prod` |
| `S3_PREFIX` | no | per-app folder within the bucket, e.g. `bsg-cards` |
| `S3_ENDPOINT` | for durable media | Tigris `https://t3.storage.dev` / Linode `https://us-ord-1.linodeobjects.com` |
| `S3_REGION` | with S3 | Tigris `auto`; Linode `us-ord-1` |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | with S3 | bucket credentials |
| `S3_FORCE_PATH_STYLE` | no | `false` for Tigris / Linode / R2; `true` for MinIO |

## Day-2

- **New release:** re-run `dagger call ship ...` (or publish + deploy). Migrations apply automatically.
- **New schema migration:** `pnpm payload migrate:create <name>` against an empty DB, commit the file in `src/migrations/`.
- **Scale out:** with S3 media configured, bump `replicas` in `k8s/bsg-cards.yaml`.
- **Email notifications for the contact form:** not configured yet — add an email adapter (SMTP/Resend) when wanted.
```
