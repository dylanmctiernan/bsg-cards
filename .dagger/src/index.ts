/**
 * BsG Cards delivery pipeline.
 *
 * Cross-builds the production image (linux/amd64 for LKE nodes) from the repo
 * Dockerfile, publishes it to a registry, and rolls it out to the Kubernetes
 * cluster. Bunny fronts DNS + CDN + TLS, so there is no cert-manager step here.
 *
 *   dagger call build     --source=. export --path=/tmp/img   # (optional) inspect
 *   dagger call publish   --source=. --address=ghcr.io/OWNER/bsg-cards:latest \
 *                         --username=OWNER --password=env://REGISTRY_TOKEN
 *   dagger call deploy    --manifests=./k8s --image=ghcr.io/OWNER/bsg-cards@sha256:... \
 *                         --kubeconfig=file://./lke-kubeconfig.yaml
 *   dagger call ship      --source=. --address=... --username=... --password=env://... \
 *                         --kubeconfig=file://./lke-kubeconfig.yaml
 */
import {
  dag,
  Container,
  Directory,
  Secret,
  Platform,
  object,
  func,
  argument,
} from "@dagger.io/dagger"

const IMAGE_PLACEHOLDER = "REGISTRY/bsg-cards:latest"

@object()
export class BsgCards {
  /**
   * Build the production image for a target platform (default linux/amd64).
   * Reuses the repo Dockerfile so there is one source of truth.
   */
  @func()
  build(
    @argument({
      ignore: [
        "node_modules",
        ".next",
        ".git",
        ".dagger",
        "tests",
        "playwright-report",
        "test-results",
      ],
    })
    source: Directory,
    platform = "linux/amd64",
  ): Container {
    return source.dockerBuild({ platform: platform as Platform })
  }

  /**
   * Build and push the image to a registry, returning the digest-pinned ref
   * (e.g. ghcr.io/owner/bsg-cards@sha256:...). Pass that ref to `deploy`.
   */
  @func()
  async publish(
    source: Directory,
    address: string,
    username: string,
    password: Secret,
    platform = "linux/amd64",
  ): Promise<string> {
    const registryHost = address.split("/")[0]
    return this.build(source, platform)
      .withRegistryAuth(registryHost, username, password)
      .publish(address)
  }

  /**
   * Roll a specific image out to the cluster: applies the manifests (with the
   * image substituted) and waits for the rollout. Assumes the `bsg-cards`
   * Secret already exists (apply k8s/secret.yaml first).
   */
  @func()
  async deploy(
    manifests: Directory,
    image: string,
    kubeconfig: Secret,
  ): Promise<string> {
    return dag
      .container()
      .from("alpine/k8s:1.33.0")
      .withMountedSecret("/root/.kube/config", kubeconfig)
      .withEnvVariable("KUBECONFIG", "/root/.kube/config")
      .withMountedDirectory("/manifests", manifests)
      .withEnvVariable("IMAGE", image)
      // Substitute the image, apply, then wait for the rollout to complete.
      .withExec([
        "sh",
        "-c",
        `sed "s|${IMAGE_PLACEHOLDER}|$IMAGE|g" /manifests/bsg-cards.yaml | kubectl apply -f - && ` +
          `kubectl -n bsg-cards rollout status deploy/bsg-cards --timeout=300s`,
      ])
      .stdout()
  }

  /**
   * One-shot: build → publish → deploy.
   */
  @func()
  async ship(
    source: Directory,
    address: string,
    username: string,
    password: Secret,
    kubeconfig: Secret,
  ): Promise<string> {
    const ref = await this.publish(source, address, username, password)
    return this.deploy(source.directory("k8s"), ref, kubeconfig)
  }
}
