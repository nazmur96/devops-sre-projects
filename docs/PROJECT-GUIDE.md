# DevOps / SRE Hands-On Project Catalog — Deduplicated

**Design:** Independent, small projects. One main learning objective per project; only use several services when the objective requires multiple services. **Do not interpret the sequence as one giant Sock Shop implementation.**

**How it's organised:** by **where the app runs**, with the target-independent skills before and after the three deployment tracks.

- **Part 0 — Foundations (`F-`):** Git, containers, GitHub Actions, Terraform, and AWS accounts, identity, networking and storage. Needed by every track.
- **Part 1 — Linux servers and EC2 (`VM-`):** apps on plain Linux servers (homelab VMs), then on EC2.
- **Part 2 — Kubernetes and EKS (`K8S-`):** apps on Kubernetes, mostly practised locally on kind first.
- **Part 3 — ECS, Fargate and serverless (`SL-`):** AWS runs the servers or the cluster.
- **Part 4 — Operations (`OPS-`):** observability, reliability, data and recovery; ends with a comparison of the three tracks.

The three tracks are different trade-offs, not old versus new: EC2 still runs a great deal of production, Kubernetes is the most portable, and ECS/Lambda are very common in AWS-only companies. A sensible order is Part 0, then the tracks in order, dipping into Part 4 as soon as you have something running. Inside each part, projects are ordered from basic to advanced.

**How to use:** Pick any project, build the smallest setup that demonstrates the idea, deliberately break one thing, and save a short README with commands, manifests, evidence, and cleanup. `🏠` = local/free option; `☁️` = cloud/billable; `🔀` = either. AWS projects can reuse an existing EKS cluster instead of building a new one for each lab.

**Sources consolidated:** `jira-backlog.md` (94 active tickets plus removed/deferred notes); `technical-spec.md` (reference specs, not extra projects); `k8s projects.md` (25 ideas); `Secure Shop Scenario-Based Projects for HTTPS, TLS and Kubernetes Ingress.md`; `ssl_tls-certificate.md`; the [ESO + EKS Pod Identity guide](https://github.com/nazmur96/devops-sre-authentication/blob/main/posts/eso-eks-pod-identity.md); later additions from Helm, Argo CD, Kargo, GitHub Actions, S3, EC2, load-balancer and AWS networking courses, and the stacksimplify EKS and ECS/Fargate masterclass repos. Similar projects are **merged by outcome**, not repeated because they use a different title. Distinct mechanisms remain separate labs.

## Part 0 — Foundations (every deployment target)

Skills every track depends on, whatever the app finally runs on.

### Git and containers

#### F-01. Prevent leaked secrets with Git hooks 🏠
**Learn:** pre-commit, Gitleaks/TruffleHog, YAML/JSON validation.  
**Build:** Pre-commit hooks in a tiny Git repository.  
**Prove:** A fake key and invalid YAML cause commits to be rejected.

#### F-02. Production-quality multi-stage Docker images 🏠
**Learn:** Dockerfile design for Go, Node or Java; non-root runtime; minimal images.  
**Build:** Containerize **one** tiny API with a build stage and small runtime image. Optionally repeat for all three languages.  
**Prove:** Verify image size, image user, health endpoint and runtime memory constraints. Three more outcomes:
- **The container stops cleanly:** with a shell-form `CMD`, the app isn't PID 1, never gets SIGTERM and `docker stop` waits the full 10 seconds before killing it; switch to exec form (or `ENTRYPOINT` + `CMD`, or `--init`) and show it shuts down at once and finishes in-flight requests.
- **No secret ends up in the image:** a build that needs a private package token leaks it when passed as `ARG`/`ENV` (visible in `docker history`); pass it with `RUN --mount=type=secret` instead and show it's gone from every layer.
- **One tag runs on Intel and ARM:** build a multi-platform image (`linux/amd64,linux/arm64`) with Buildx and show the same tag runs on an ARM machine (a Graviton instance, an Apple-silicon Mac or QEMU), so it can move to cheaper ARM nodes.

Works the same with Docker or Podman.

#### F-03. Speed up Docker builds using layer caching 🏠
**Learn:** build cache invalidation and Dockerfile instruction order.  
**Build:** Compare `COPY . .` before dependency installation versus copying lockfiles first.  
**Prove:** Time two builds after a source-only change; document cache-hit differences.

#### F-04. Secure image supply chain and registry publishing 🔀
**Learn:** Trivy, image digests, OCI labels, immutable tags and registry policies.  
**Build:** Scan an image, reject HIGH/CRITICAL findings under a defined policy, pin a base-image digest and publish to ECR or a local registry.  
**Prove:** Vulnerable image fails; tagged SHA image is published; immutability prevents overwriting it.

#### F-05. Compose networking for a small three-tier app 🏠
**Learn:** container DNS, isolated networks, dependencies and health checks.  
**Build:** Web/API + database with separated frontend/backend/data networks.  
**Prove:** API reaches DB by service name; frontend cannot reach DB directly. Make it a dependable local environment:
- **The database's data survives:** on a named volume it survives `compose down` and a rebuild, and `compose down -v` deletes it; back the volume up to a tar file and restore it into a fresh volume. Config files come in as a **read-only** bind mount the container can't change, and scratch space as `tmpfs` that's gone on restart. Show the trap where mounting an empty volume over a directory hides what the image put there.
- **It starts in the right order:** the API waits for `depends_on: condition: service_healthy` on the database, so a cold start never fails on the first connection.
- **It's quick to develop in:** `compose watch` syncs source changes into the running container (and rebuilds when dependencies change) without a manual rebuild, and an optional `tools` profile (e.g. Adminer) only starts when asked for.

#### F-06. Self-hosted OCI registry and Helm chart repository 🏠
**Learn:** private artifact storage, authentication, image pulls and chart distribution.  
**Build:** Run a local private OCI registry, publish an image and a Helm chart as an OCI artifact.  
**Prove:** A second environment authenticates and pulls an immutable version. Make the chart **trustworthy to consumers**: sign the OCI chart with cosign (or a classic `.tgz` with `helm package --sign` and a `.prov` file), and show the consumer's verify step accepts it and rejects a tampered copy. Optionally publish the same chart to a public repo (GitHub Pages with chart-releaser, or an OCI registry) and list it on Artifact Hub. (This merges the two closely related private-registry/Helm-repository exercises.)

**More drills:** make clusters survive an upstream registry outage with a pull-through cache or mirror (Harbor's proxy cache, a registry mirror in the container runtime's or Talos's config, or ECR pull-through cache on AWS); stop the mirror mid-pull, see `ImagePullBackOff`, and recover.

### CI/CD with GitHub Actions

#### F-07. GitHub Actions code-quality pipeline 🏠
**Learn:** lint, tests, static analysis and failed-build feedback.  
**Build:** One GitHub Actions workflow that runs lint/tests and a code-quality gate.  
**Prove:** Intentionally introduce a lint or test failure and see PR checks turn red.

#### F-08. Build, scan and publish Docker images with GitHub Actions 🔀
**Learn:** CI jobs, build caching, image SHA tagging, scanning and artifact publishing.  
**Build:** Commit-triggered pipeline: test → build → scan → push.  
**Prove:** Published digest matches the build; a failed scan prevents publishing. Tag images with the run number plus short commit SHA (e.g. `v42-1a2b3c4`) so every tag traces back to a run and a commit, and push only after a smoke test against the running container passes (`if: success()`), so the registry never holds an image that failed to start.

#### F-09. Secure GitHub Actions AWS access using OIDC ☁️
**Learn:** IAM trust policies, short-lived role assumption, environment restrictions.  
**Build:** Federate a GitHub workflow to an AWS role without storing AWS access keys.  
**Prove:** `aws sts get-caller-identity` shows the assumed role; unauthorized branch cannot assume it.

#### F-10. Environment-aware CI/CD approvals and notifications 🏠
**Learn:** dev/staging/prod variables, environment gates and build event notifications.  
**Build:** A workflow with per-environment configuration, approval for production and a small webhook/notification consumer.  
**Prove:** Development runs unattended; production waits for approval; failures generate a notification. Use GitHub environments properly: the same variable/secret names (`APP_URL`, `DEBUG_MODE`) with different values per environment instead of `DEV_`/`PROD_` prefixes (environment values override repository values); deployment branch rules so only `main` can use `prod`; required reviewers with "prevent self-review"; and a short wait timer. Show that a job from a feature branch can't read `prod` secrets. Note: protection rules on **private** repos need a paid plan (Team/Enterprise); on the free plan they only work on public repos.

#### F-11. Harden GitHub Actions workflows 🏠
**Learn:** why `uses: some/action@v7` trusts whatever that tag points to *today*, and pinning actions to a full commit SHA (with the version in a comment) kept current by Dependabot; least-privilege `permissions:` for `GITHUB_TOKEN` (default `contents: read`, widen per job); script injection: a `${{ github.event.pull_request.title }}` or branch name pasted into `run:` is executed as shell, so pass untrusted values through `env:` and quote them; `pull_request` vs `pull_request_target` (the latter runs fork PRs with your secrets and a write token); secrets never reaching fork PRs; masking (`::add-mask::`) and why secrets must never be echoed; restricting which actions the repo or org may use; static checks with `actionlint` and `zizmor`.  
**Build:** Take the pipeline from F-08 and harden it: SHA-pinned actions, a top-level `permissions: contents: read`, per-job write scopes only where needed (e.g. `packages: write`, `id-token: write` for F-09), Dependabot for `github-actions`, and an `actionlint` + `zizmor` job that runs on every PR.  
**Prove:** A test branch named `x$(id)` or a PR title with a payload executes in the vulnerable version and is inert after moving it to `env:`; a job without `contents: write` cannot push a tag; `zizmor` flags an unpinned action and a `pull_request_target` checkout of PR code; Dependabot opens a PR bumping a pinned SHA. (Do this before turning Actions on for a real repo; pairs with F-01 for secrets and F-04 for image supply chain.)

#### F-12. Shared pipeline library: reusable workflows and composite actions 🏠
**Learn:** reusable workflows (`on: workflow_call` with typed `inputs`, `secrets`, `outputs`) vs composite actions (`runs: using: composite`, steps only, no jobs); calling them from another repo (`org/repo/.github/workflows/build.yml@v1`, `org/repo/actions/x@v1`); passing secrets explicitly vs `secrets: inherit`; step → job → workflow outputs; versioning the library with tags (and SHAs per F-11); when a plain `run:` script is simpler. (JavaScript and Docker custom actions are noted but not built; composite covers most DevOps needs.)  
**Build:** A `ci-library` repo holding a reusable `build-scan-push.yml` workflow (inputs: image name, context path, push on/off; output: image digest) and a composite action that writes a build-info file (app, env, commit, run number, actor, UTC time) and uploads it as an artifact. Two small app repos call the workflow and action; each keeps only its own unit-test job and calls the shared one with `needs:`.  
**Prove:** Both apps build, scan and push through the same library; the digest output from the reusable workflow is used by a later job in the caller; a change in the library released as `v1.1` reaches both apps by bumping one reference, while an app pinned to `v1.0` is unaffected; a missing required input fails with a clear error.

#### F-13. Fast, cheap CI: filters, caching, matrix and concurrency 🏠
**Learn:** event filters (`branches`, `paths`, `paths-ignore`; filters inside one event are ANDed, separate events each trigger a run) and activity types (`opened`, `synchronize`, `reopened`, `ready_for_review`); job-level `if:` with `startsWith`/`contains`; dependency caching with `actions/cache` (key from `hashFiles()`, `restore-keys` fallback, `cache-hit` output) and built-in caching in `setup-*` actions; artifacts vs cache (artifacts keep files produced by a run; cache reuses downloads between runs) and artifact retention; `strategy.matrix` (with `fail-fast` and `max-parallel`); `concurrency` groups with `cancel-in-progress`, at workflow or job level, keyed per branch (`${{ github.workflow }}-${{ github.ref }}`).  
**Build:** One app repo whose CI runs only when app or workflow files change, caches dependencies, tests across three runtime versions in a matrix, uploads test reports with a short retention, and cancels superseded runs on the same branch. Deploy jobs use a separate concurrency group with `cancel-in-progress: false` so two deploys never overlap and an in-flight deploy is never killed.  
**Prove:** A README-only commit starts no run; second run shows a cache hit and a measured time saving (record before/after minutes); changing the lockfile misses the exact key but restores from `restore-keys`; the matrix produces one job per version and one failing version is visible on its own; three quick pushes leave only the last CI run, while two deploys queue instead of running together. Scale it to a **monorepo of many services**: a `plan` job works out which services changed since the last release (a change in a shared library marks every service that uses it) and outputs a JSON list that drives a dynamic `matrix`, so only those images are built (with a `max-parallel` cap); a final job re-tags every unchanged image to the same `sha-<commit>` without rebuilding (`docker buildx imagetools create` or `crane tag`), so one tag always means one complete, deployable version of the whole system. Prove a one-service change builds one image yet the release tag exists for all of them, and that CD deploys by that single tag.

### Terraform

#### F-14. Terraform remote state, modules and locks ☁️
**Learn:** S3 backend, locking, reusable modules, tags and environments.  
**Build:** Terraform project with separate networking module and remote state.  
**Prove:** Two simultaneous applies cannot corrupt state; `terraform plan` is clean after apply. Lock with the S3-native lock file (`use_lockfile = true`, Terraform 1.10+; the DynamoDB lock table is deprecated). Turn on bucket versioning, deliberately overwrite or corrupt the state, and restore the previous version from S3. Split the infrastructure into **layers applied separately** (network, then cluster or compute, then app) with their own state files, where each later layer reads the earlier one's outputs through `terraform_remote_state` (or SSM parameters), and show that changing the app layer can't touch the network. Publish the networking module from its own repo with a version tag, consume it from dev and prod at different versions, and upgrade dev first.

#### F-15. Test Terraform infrastructure and detect drift ☁️
**Learn:** `terraform plan`, Terratest and unauthorized/manual changes.  
**Build:** Test a simple AWS module; change one resource outside Terraform; schedule a plan/check.  
**Prove:** Validation flags the drift and a controlled apply reconciles it.

**More drills:** have the scheduled drift check open a pull request or issue describing the drift instead of just failing; sweep every state (every cluster, every environment) and produce one fleet-wide drift report; and practise the case where the drift is actually wanted, by codifying it rather than reverting it.

#### F-16. Terraform in CI/CD: plan on PR, apply after approval ☁️
**Learn:** running Terraform from a pipeline instead of a laptop; GitHub Actions logging into AWS with OIDC (F-09), with a read-only role for `plan` and a separate apply role usable only from `main` and the `prod` environment; `terraform fmt -check`, `validate`, `tflint` and a security scan (`trivy config` or `checkov`) as PR checks; saving the plan file as an artifact and applying **exactly that plan**; posting the plan to the PR; a `concurrency` group so two applies never run at once (F-13); remote state with locking (F-14).  
**Build:** A Terraform repo (e.g. the VPC from F-20) with a GitHub Actions workflow: on PR, run checks and `plan` with the read-only role and comment the plan on the PR; on merge to `main`, wait for approval on the `prod` environment (F-10), then apply the saved plan with the apply role.  
**Prove:** A PR that opens SSH to `0.0.0.0/0` is flagged by the scan; the PR shows the plan before anyone approves; the plan role can't create anything (AccessDenied if a step tries); applying a plan that's gone stale because state changed is refused; no AWS access keys are stored anywhere. (The course this came from used Jenkins with stored access keys; the same flow works in Jenkins with OIDC or an instance role, but this catalog standardises on GitHub Actions. Atlantis is a PR-driven alternative.)

### AWS accounts, identity, networking and storage

#### F-17. Administer AWS/EKS without long-lived access keys ☁️
**Learn:** federated login from your identity provider into an IAM role (Authentik here; IAM Identity Center is the AWS-native alternative), AWS CLI profiles, EKS access entries and kubeconfig.  
**Build:** Set up a developer workstation using temporary identity credentials.  
**Prove:** `aws sts get-caller-identity` and `kubectl auth can-i` confirm the expected identity and permissions. Give EKS three access levels, each mapped from an IAM role through **access entries** (not the deprecated `aws-auth` ConfigMap): cluster admin, cluster-wide read-only, and a developer who can deploy only in their own namespace (an access policy scoped to that namespace, or a Kubernetes group bound by RBAC); show each role can do exactly its job and nothing more.

#### F-18. IAM roles end to end: every way a person or service gets AWS access without keys ☁️
**Learn:**
- **Two policies per role:** the **trust policy** says who may assume the role (an account, a role, a service such as `ec2.amazonaws.com`, or a federated OIDC/SAML provider); the **permissions policy** says what the role can do. Session duration is 1 to 12 hours, but a chained role (a role assuming another role) gets at most 1 hour.
- **Every way to get a role, side by side:**
  - a person federating from Authentik (F-17);
  - CI through GitHub OIDC (F-09);
  - another account through `sts:AssumeRole` (F-19);
  - an EC2 instance profile (VM-14);
  - ECS's **task role** (what the app can do) vs **execution role** (what ECS needs to pull the image, write logs and fetch secrets) (SL-01);
  - a Lambda execution role (SL-04);
  - IRSA and Pod Identity for pods (K8S-17, K8S-18, K8S-46);
  - **IAM Roles Anywhere** for machines outside AWS, which authenticate with X.509 certificates from your own CA;
  - **service-linked roles**, which AWS creates and you can't edit.
- **`iam:PassRole`:** handing a role to a service (launching an instance, creating a Lambda) needs permission to pass that role. Restrict it to specific roles and services with the `iam:PassedToService` condition, because passing an admin role to a service you control is a classic privilege escalation.
- **Confused deputy:** a role or resource policy trusted by an AWS service should pin `aws:SourceAccount` or `aws:SourceArn`, so the service can't be tricked into acting for someone else's resource.
- **How a request is decided:** an explicit deny anywhere wins; SCPs and resource control policies (F-19), permissions boundaries and session policies only limit; the request needs an Allow in an identity or resource policy. AccessDenied messages now name the policy type that denied; EC2's encoded messages are read with `aws sts decode-authorization-message`.
- **Least privilege from real usage:** IAM Access Analyzer can generate a policy from a role's CloudTrail activity, and last-accessed information shows permissions that are never used.

**Build:** One small app (it reads a file from S3 and a secret from Secrets Manager) gets its access through every route above, all in Terraform with no IAM users and no access keys:
- an EC2 instance with an instance profile;
- an ECS task with separate task and execution roles;
- a Lambda;
- a pod with Pod Identity;
- a GitHub Actions job;
- a cross-account role;
- a homelab machine through IAM Roles Anywhere, with a trust anchor on your own CA (step-ca or similar), using `aws_signing_helper` as the CLI's `credential_process`.

**Prove:**
- Each consumer runs `aws sts get-caller-identity` and shows its own role and session name. The account has no access keys and no IAM users.
- **Break and fix each one, using only the error and CloudTrail:**
  - a GitHub OIDC trust condition that names the wrong branch;
  - creating the Lambda without `iam:PassRole`. Then grant PassRole for only that role and only `lambda.amazonaws.com`, and show a developer still can't pass an admin role to EC2.
  - An ECS task that won't start because the *execution* role can't read the secret, vs one that starts and then gets AccessDenied because the *task* role lacks S3. Name which role is at fault each time.
  - An SCP deny (F-19) that beats an administrator's Allow; the error message names the SCP.
  - A pod with no Pod Identity association falling back to the node's role. Block it with an IMDS hop limit of 1, and show the pod then gets no credentials.
- **Least privilege:** start the app's role with broad S3 access, run it for a while, generate a policy from CloudTrail with Access Analyzer and swap it in. The app still works, and last-accessed information confirms nothing it uses was removed.
- **Chained sessions:** a session from a chained role expires after an hour, whatever duration was requested.
- **Roles Anywhere:** the homelab backup job (VM-06) uploads to S3 with only a certificate. Revoke the certificate or disable the trust anchor, and access stops.
- **Review:** every role or bucket policy that trusts an AWS service has an `aws:SourceAccount` or `aws:SourceArn` condition. Open one service-linked role (Auto Scaling or Elastic Load Balancing) and show its trust is the service and its policy can't be edited.

(The one place for the role model; F-09, F-17, F-19, VM-14, SL-01, SL-04, K8S-17, K8S-18 and K8S-46 each use one of these routes.)

#### F-19. Multi-account foundation: Organizations, SCPs and cross-account roles ☁️
**Learn:** why separate accounts are the real blast-radius boundary (dev, prod, shared services, security/log archive); AWS Organizations, OUs and the management account; Service Control Policies as **guardrails that never grant** permissions and don't apply to the management account (e.g. deny regions other than eu-central-1, deny leaving the organization, deny turning off CloudTrail or GuardDuty); cross-account roles (trust policy naming the source account or role, `sts:AssumeRole`, `ExternalId` for third parties, session tags/source identity for audit); federated login from your IdP (Authentik here, per podinfo ADR-0004; IAM Identity Center is the AWS-native alternative) into a role in each account; an organization CloudTrail into a log-archive account; Control Tower (landing zone, guardrails, Account Factory) as the managed version, studied but optional; sharing resources across accounts with RAM.  
**Build:** In Terraform where possible: an organization with `Workloads/Dev`, `Workloads/Prod` and `Security` OUs, one or two member accounts, SCPs attached to the OUs, a deploy role in each member account trusted only by a CI role in a tooling account (pairs with F-09 and F-16), Authentik federation into an admin role per account, and an organization trail.  
**Prove:** Even an admin in a member account can't launch in a denied region or stop CloudTrail; the CI role can assume the dev deploy role but not prod's without the extra condition; CloudTrail in the log-archive account records who assumed what (with source identity); a RAM share from F-23 appears in the member account. Note: creating and closing AWS accounts is slow and partly irreversible (closed accounts stay suspended for 90 days), so plan the account list before running this. (Overlaps phase 12, multi-account, of the DevSecOps template.)

**Let developers create roles without escalating:** give a developer role permission to create IAM roles for their apps only when the new role carries a **permissions boundary** (`iam:PermissionsBoundary` condition), and deny changing or removing the boundary itself. A role's effective permissions are what its policies allow *and* the boundary allows (and SCPs, too). Prove: the developer creates an app role fine; creating one without the boundary is denied; attaching `AdministratorAccess` to the new role still can't reach IAM or other teams' resources; the IAM Policy Simulator shows which layer denied each call.

#### F-20. Build a 3-tier AWS VPC with public/private subnets ☁️
**Learn:** VPC CIDRs, subnet route tables, IGW, NAT gateway, SGs and NACLs.  
**Build:** Public ALB tier, private API tier and isolated database tier over two AZs; use NAT or VPC endpoints for required outbound access.  
**Prove:** Internet reaches ALB, not private database; API can reach its intended dependencies. Reach private instances with **SSM Session Manager** (or an EC2 Instance Connect Endpoint), with no SSH port open and no bastion: never copy a private key onto a public instance to "hop" into the private one. Confirm the private instance's outbound traffic leaves through the NAT gateway's Elastic IP (`curl ifconfig.me`).

#### F-21. Build restrictive AWS security groups and test traffic ☁️
**Learn:** stateful SG behavior, ingress/egress rules and dependency paths.  
**Build:** Separate ALB, application and database security groups.  
**Prove:** Only ALB → app and app → DB allowed; invalid paths fail. Write the rules as **security group → security group** references (the app SG allows the ALB's SG; the DB SG allows the app's SG), not IP ranges, and with no SSH from `0.0.0.0/0`. Remove the default "allow all" outbound rule from one SG and show what breaks. Add a NACL that blocks a port, and show that NACLs are stateless (return traffic on ephemeral ports needs its own rule), unlike security groups. Turn on VPC Flow Logs (to CloudWatch Logs or S3) and find each blocked attempt as a `REJECT` record with Logs Insights or Athena; note that a security-group deny and a NACL deny look the same in Flow Logs, so the record tells you *that* traffic was dropped, not *which* layer dropped it.

**Network troubleshooting drills:** besides Flow Logs (which record the metadata of traffic that actually flowed), use **VPC Reachability Analyzer**, which checks the configured path without sending a single packet; turn on ALB access logs to S3 and query them with Athena, Route 53 Resolver query logs, and watch the NAT gateway's metrics. Break and diagnose: a security group blocking the database (Reachability Analyzer names the blocking rule), a wrong NACL, a missing NAT route, a DNS name that doesn't resolve (Resolver query logs), an ALB returning 502/504 (ALB logs and target metrics), NAT gateway port exhaustion (`ErrorPortAllocation`), unexpected outbound traffic (Flow Logs) and someone changing a route table (CloudTrail).

#### F-22. Private access to AWS services: VPC endpoints and PrivateLink ☁️
**Learn:** gateway endpoints (S3, DynamoDB; free, added as route-table entries) vs interface endpoints (an ENI per AZ with private DNS; billed per hour per AZ plus per GB); endpoint policies and the bucket-policy condition `aws:SourceVpce`; which endpoints a private EKS or EC2 workload needs to run with **no NAT** (ECR `api` and `dkr`, S3 for image layers, STS, CloudWatch Logs, SSM, EC2/ELB for controllers); PrivateLink endpoint services: publish a service behind an NLB so another VPC or account reaches it through its own interface endpoint, with allowed principals and connection acceptance; why PrivateLink works even when the two VPCs' CIDRs overlap (peering doesn't, see F-23).  
**Build:** Take the private subnets from F-20 and remove the NAT route; add the S3 gateway endpoint and the interface endpoints the workload needs; restrict the S3 endpoint policy to one bucket and that bucket's policy to the endpoint. Then, in a second VPC (ideally a second account from F-19), consume an internal API exposed as a PrivateLink endpoint service behind an NLB.  
**Prove:**
- With no NAT, the instance or EKS node still pulls images from ECR, writes logs and is reachable through Session Manager; remove the ECR `dkr` endpoint and image pulls fail.
- `nslookup` of an AWS service name returns a private IP from your subnet once private DNS is on.
- The bucket rejects access that doesn't come through the endpoint, and the endpoint policy blocks any other bucket.
- The consumer VPC reaches the internal API through its endpoint, with overlapping CIDRs, and is refused until the provider accepts or allow-lists it.
- Compare a month of NAT gateway cost with the interface endpoints' cost for the same traffic and note where endpoints are cheaper and where they aren't.

#### F-23. Connect VPCs: peering vs Transit Gateway ☁️
**Learn:** VPC peering (one-to-one, routes needed on **both** sides, no overlapping CIDRs, **not transitive**: A↔B and B↔C does not give A↔C); Transit Gateway as a hub (attachments, TGW route tables, association vs propagation, blackhole routes); segmenting environments with separate TGW route tables so dev can't reach prod but both reach shared services; sharing a TGW with another account through Resource Access Manager (RAM); cost per attachment-hour and per GB; where PrivateLink (F-22) is the better fit (exposing one service rather than joining networks). Cloud WAN is noted as the multi-region, policy-driven successor for large estates, not built.  
**Build:** Three small VPCs (dev, prod, shared) with non-overlapping CIDRs. First connect dev↔shared and shared↔prod with peering; then replace peering with a Transit Gateway with two route tables, shared through RAM with a second account (F-19) that attaches its own VPC.  
**Prove:** With peering, dev reaches shared but not prod even though shared reaches prod; a peering request between overlapping CIDRs is refused. With the TGW, dev and prod both reach shared, dev→prod is blocked by the route-table design (not by security groups), and the second account's VPC joins through the RAM share. Flow Logs (F-21) show where traffic stops. Destroy the TGW and attachments at the end.

#### F-24. Site-to-site VPN from the homelab to AWS, with hybrid DNS 🔀
**Learn:** AWS Site-to-Site VPN (customer gateway, virtual private gateway or TGW attachment, two IPsec tunnels for redundancy, static routes vs BGP); running the on-prem side yourself on Proxmox with VyOS or strongSwan; NAT traversal when the homelab sits behind a home router (UDP 500 and 4500); non-overlapping CIDRs between the home LAN and the VPC; Route 53 **private hosted zones** associated with a VPC; Route 53 Resolver inbound endpoints (homelab resolves AWS private names) and outbound endpoints with forwarding rules (AWS resolves `*.home.lab` names on the homelab DNS).  
**Build:** A VyOS (or strongSwan) VM on Proxmox as the customer gateway, a VPN connection to the VPC from F-20 (or to the TGW from F-23), routes on both sides, a private hosted zone `aws.internal` with a record for a private instance, and Resolver inbound/outbound endpoints with one forwarding rule.  
**Prove:** A homelab machine pings and `curl`s a private EC2 instance by its `aws.internal` name; the private instance resolves and reaches a homelab service by its `home.lab` name; stopping one tunnel keeps traffic flowing on the other; with BGP, routes appear and disappear automatically when a tunnel drops. Resolver endpoints and the VPN bill by the hour, so destroy them after the lab.

#### F-25. S3 access control and encryption ☁️
**Learn:** identity policies (attached to a role) vs bucket policies (attached to the bucket, with a `Principal`); the S3 actions that matter (`ListBucket` on the bucket ARN vs `GetObject`/`PutObject`/`DeleteObject` on `bucket/*`); explicit Deny beats any Allow; cross-account access needs an Allow on **both** sides; Block Public Access and Object Ownership "bucket owner enforced" (ACLs off) as guardrails; pre-signed URLs (and that a URL signed with temporary role credentials dies when that session expires, whatever `--expires-in` says); SSE-S3 vs SSE-KMS with a customer-managed key and S3 Bucket Keys; enforcing HTTPS with a Deny on `aws:SecureTransport = false`. Uses roles only, no IAM users or access keys.  
**Build:** In Terraform: one private bucket with SSE-KMS by default, a bucket policy that denies non-TLS requests and allows one reader role and one writer role, and a customer-managed KMS key whose policy lets only the reader role decrypt. Optionally a second account's role granted read access from both sides.  
**Prove:**
- The reader can list and download but not upload; the writer can upload but not delete.
- A role with `s3:GetObject` but no `kms:Decrypt` gets AccessDenied on download: S3 permission alone isn't enough.
- A plain-HTTP request (`aws s3 cp --endpoint-url http://…`) is refused by the Deny.
- Making the bucket public needs **both** Block Public Access off and a `Principal: "*"` policy; turn it straight back on.
- A pre-signed URL works for its lifetime, then fails; one signed from a short session fails as soon as the session ends.
- The cross-account role is denied until both its own policy and the bucket policy allow it.

(Builds on K8S-17/K8S-18, where a pod gets S3 access, and OPS-15, where KMS encrypts one object; this is the bucket-side model behind both.)

**Find and stop risky content:** plant fake personal data (sample names, card numbers) in a bucket and have **Macie** discover and classify it; turn on **GuardDuty Malware Protection for S3** for an upload bucket and show an EICAR test file being tagged as malicious so downstream processing ignores it, while a clean file passes.

#### F-26. S3 versioning, lifecycle and replication ☁️
**Learn:** versioning (overwrites and deletes keep old versions; a delete becomes a delete marker); storage classes (Standard, Standard-IA, Intelligent-Tiering, One Zone-IA, Glacier Instant/Flexible/Deep Archive) and their retrieval fees and minimum storage durations; lifecycle rules (transition by age, expire noncurrent versions, abort incomplete multipart uploads, filter by prefix or tag); Same- and Cross-Region Replication (needs versioning on both buckets and an IAM role S3 assumes; only new objects replicate, so existing ones need Batch Replication); Object Lock in compliance mode for ransomware-proof backups.  
**Build:** In Terraform: a versioned backup bucket with lifecycle rules (Standard → Standard-IA at 30 days → Glacier Flexible Retrieval at 90; noncurrent versions expire after 30 days; incomplete uploads aborted after 7), CRR to a bucket in a second region with its own KMS key, and a separate bucket with Object Lock.  
**Prove:** Delete and overwrite a file, then recover both from versions; a new object appears in the replica with `x-amz-replication-status: COMPLETED`, while an object uploaded before replication was enabled doesn't until a Batch Replication job runs; a Glacier-class object can't be read until it's restored; an Object Lock-protected version can't be deleted even by an admin. Write down the monthly cost of the same 100 GB in each class, including retrieval. (OPS-20 covers whole-region failover for an app; this is the storage layer it relies on.)

#### F-27. Automated AWS cost controls ☁️
**Learn:** AWS tags, cost monitoring, budget alarms and scheduled cleanup.  
**Build:** Tag sandbox resources, create a budget alert and safe stop/cleanup automation.  
**Prove:** Automation targets only opt-in sandbox resources; capture estimated costs. Include the resources that bill even when idle: NAT gateways (hourly plus per-GB), unattached Elastic IPs and all public IPv4 addresses, unattached EBS volumes, old snapshots and idle load balancers; have the cleanup report them and show their cost in Cost Explorer.

**Find waste, not just tag it:** deploy deliberately wasteful resources (an oversized idle instance, unattached volumes, an idle load balancer, old snapshots, an unused Elastic IP), find them with Compute Optimizer, Trusted Advisor's cost checks and Cost Explorer, and run the cleanup on a schedule in **dry-run** mode first (report only), honouring an exemption tag, before letting it delete; record the savings.

#### F-28. Detect and respond to threats and misconfigurations on AWS ☁️
**Learn:** what each AWS detective service answers: GuardDuty (threats found in CloudTrail, VPC Flow Logs and DNS logs, with EC2, IAM, S3, EKS and malware findings), AWS Config (how every resource is configured and how that changed over time, with managed rules and conformance packs), Security Hub (one place for all findings, plus the CIS and AWS Foundational Security Best Practices checks), Inspector (known vulnerabilities in EC2, ECR images and Lambda), IAM Access Analyzer (resources shared outside your account) and CloudTrail (who did what); turning them on organisation-wide with a delegated administrator (F-19); routing findings through EventBridge to SNS, Slack or a ticket; fixing known-safe problems automatically with SSM Automation; an incident-response runbook for a compromised EC2 instance or leaked credentials (contain, collect evidence, eradicate, recover, write it up).
**Build:** In a sandbox account: enable the services; deploy deliberately insecure resources (a public S3 bucket, a security group with SSH open to the world, an unencrypted EBS volume, an IAM user with an old access key, a test EC2 instance); add Config rules plus one custom rule backed by Lambda for a team rule (say, every resource has an `owner` tag); EventBridge rules that send high-severity findings to Slack; SSM Automation that closes the open security group and blocks public access on the bucket.
**Prove:**
- Every insecure resource is caught: a non-compliant Config rule, a failed Security Hub control, and an Access Analyzer finding for the public bucket.
- GuardDuty findings arrive in Slack within minutes, first from sample findings, then from a real simulation on an isolated instance (queries to GuardDuty's test domains, or the `amazon-guardduty-tester`).
- The open security group and the public bucket are fixed automatically, and the fix shows in Config's history and CloudTrail under the automation's identity.
- Run the EC2 incident runbook on the "compromised" instance: a quarantine security group cuts its traffic (confirm in Flow Logs, F-21), it's detached from its Auto Scaling group, its EBS volume is snapshotted for evidence, its role's active sessions are revoked, and you write a short incident report.
- Inspector lists a known-vulnerable package on an instance or ECR image.
- Record what each service costs for the sandbox (Config and GuardDuty bill per item evaluated) and scope them down or turn them off afterwards.

(The AWS-account counterpart of VM-05's host compliance and K8S-49's runtime detection with Falco.)

**Who did what (auditing drills):** use a multi-region trail with **log file validation** and KMS encryption, delivered to a protected S3 bucket (Object Lock, F-26) and to CloudWatch Logs; know that **management events** (API calls that change resources) are logged by default but **data events** (S3 object reads and deletes, Lambda invokes) must be turned on per resource, and turn them on for one test bucket; then answer each question from CloudTrail with Logs Insights or Athena: who changed a security group, who deleted a test S3 object, who edited an IAM policy (and get notified through EventBridge and SNS), which person was behind an assumed-role session, and which call returned `AccessDenied`; finally run `validate-logs` to prove the log files weren't tampered with.

## Part 1 — Track 1: Linux servers and EC2

Running apps directly on servers: still common in production (often as Auto Scaling groups), and the base the other two tracks abstract away. The Linux labs run free on a homelab (Proxmox, KVM) or any spare VMs; the EC2 labs then do the same jobs on AWS.

Most cloud and Kubernetes features are a managed version of something you can build on plain Linux, which is why these labs make cloud troubleshooting easier:

| On Linux (this track) | Cloud / Kubernetes version |
|---|---|
| HAProxy / Nginx (VM-11, VM-03) | ALB, NLB, Kubernetes Ingress |
| keepalived virtual IP (VM-11) | A load balancer's built-in high availability |
| Routing, NAT, IP forwarding (VM-09) | VPC route tables, NAT gateway |
| nftables (VM-09) | Security groups, NACLs, NetworkPolicy (roughly) |
| WireGuard (VM-09) | Site-to-site VPN |
| Packer images (VM-13) | Custom AMIs, EC2 Image Builder |
| cloud-init (VM-13) | EC2 user data |
| systemd (VM-03) | ECS/Kubernetes restarting and supervising containers |
| Health checks + rolling deploys (VM-11, VM-12) | Readiness/liveness probes, rolling updates |
| Namespaces, cgroups (VM-10) | Container isolation, CPU/memory limits |
| LVM, NFS, backups (VM-06) | EBS, EFS, snapshots |
| journald + Loki (OPS-02) | CloudWatch Logs |
| node_exporter + Prometheus (OPS-01) | CloudWatch metrics, Container Insights |

These aren't exact equivalents, but knowing the Linux side tells you what the managed service is doing for you.


### Servers and configuration

#### VM-01. Idempotent Linux workstation provisioning 🏠
**Learn:** Bash automation, safe re-runs, package installation and logging.  
**Build:** One Bash provisioner for a clean VM: OS detection, package setup, user/sudo configuration, retries and logs.  
**Prove:** Run it twice; the second run changes nothing. Run ShellCheck. Grow it into a small **ops toolkit** in its own Git repo: health-check scripts for disk, CPU, memory and a service, with thresholds and exit codes a monitor can use; `set -euo pipefail` and clear logging throughout; tests with `bats`; CI that runs ShellCheck and the tests on every push; and a systemd timer running the checks every five minutes.

#### VM-02. Linux log rotation and incident extraction 🏠
**Learn:** logrotate, awk/sed and cron.  
**Build:** Rotate sample application logs and extract ERROR/FATAL records to a report.  
**Prove:** Force a rotation and show accurate extraction without growing the source logs forever. Then do the same for the systemd journal: persistent storage with size and age limits (`SystemMaxUse`, `MaxRetentionSec`), and an extraction run from a systemd timer instead of cron.

#### VM-03. Run an app properly on a Linux server: systemd and Nginx with TLS 🏠
**Learn:** systemd units for a long-running app (a dedicated system user, `ExecStart`, `Restart=on-failure`, `RestartSec`, start-rate limits, `EnvironmentFile` with `0600` permissions for config and secrets, `WorkingDirectory`); sandboxing directives (`ProtectSystem=strict`, `PrivateTmp`, `NoNewPrivileges`, a capability bounding set) scored with `systemd-analyze security`; journald (`journalctl -u`, `-f`, priorities, persistent storage and size limits); systemd timers as the modern cron; Nginx as a reverse proxy (`proxy_pass`, upstream keepalive, `X-Forwarded-*` headers, timeouts, body-size limits), TLS from Let's Encrypt with automatic renewal (or your own CA), security headers (HSTS and friends), HTTP→HTTPS redirect, gzip and static-file caching; reading access logs with `awk` or GoAccess.  
**Build:** One VM: a small API running as a systemd service under its own user, Nginx in front serving a static site at `/` and proxying `/api`, a real or private-CA certificate.  
**Prove:**
- `kill -9` the app and systemd restarts it within seconds; a broken config makes it crash-loop until it hits the start limit, and `journalctl` shows why.
- `systemd-analyze security` drops from "UNSAFE" to a good score, and the app can no longer write outside its own directory.
- `curl -I` shows the redirect, HSTS and a valid certificate; a renewal dry-run passes.
- A log report lists the top paths, the 5xx count and the slowest requests.
- After a reboot everything comes back on its own.

(On AWS the same app comes up from user data or a baked image, VM-13, behind an ALB, VM-14.)

#### VM-04. Harden SSH and host firewall 🏠
**Learn:** SSH keys, sshd configuration, least privilege, Fail2ban, firewall safety.  
**Build:** Key-only access, restricted root login, firewall rules and a rollback plan on one VM.  
**Prove:** Authorized user can connect; password/root attempts fail; avoid locking yourself out.

#### VM-05. Prove a server is compliant: CIS scan, auditd and automated remediation 🏠
**Learn:** CIS benchmarks and their Level 1/Level 2 profiles; scanning with OpenSCAP (`oscap` with SCAP Security Guide content) and Lynis; `auditd` rules for sensitive files and privileged commands, searched with `ausearch`/`aureport`; SELinux (or AppArmor on Ubuntu) in enforcing mode: contexts, booleans, reading denials with `audit2why`; least-privilege sudo rules per group and no shared accounts; remediation as code with Ansible (generated from the scan, or community CIS roles), reviewed and tested before it touches a real server; documenting the exceptions you accept.  
**Build:** A deliberately weak VM (default install), scanned, remediated with Ansible, rescanned; a scheduled CI job re-scans and stores the report.  
**Prove:** A before/after report with the score; editing `/etc/sudoers` shows up in `aureport` with who did it; Nginx serving files from an unusual directory is blocked by SELinux until the right context is set (without turning SELinux off); a remediation that would break SSH is caught on a test VM first; when someone re-enables password login, the next scan flags it and re-running the playbook fixes it. (Builds on the manual hardening in VM-04; on AWS the equivalent checks come from Inspector and Security Hub's CIS standard.)

#### VM-06. Storage, backups and tested restores 🔀
**Learn:** tar/gzip, checksums, scheduling, retention and restore testing; LVM (physical volumes, volume groups, logical volumes, growing a volume while mounted, snapshots for consistent backups); software RAID 1 with `mdadm` (degrading and rebuilding an array); an NFS export for shared data, and disk quotas; encrypted, deduplicated backups with restic (or Borg) to S3 or MinIO, retention policies and `restic check`; consistent database dumps (`pg_dump`/`mysqldump`); systemd timers (`Persistent=true`) instead of cron; the 3-2-1 rule, and setting an RPO and RTO.  
**Build:** A cron-driven directory backup with 7-copy retention and SHA-256 verification first; then a server with data on LVM over RAID 1, an NFS share, and nightly restic backups of files plus a PostgreSQL dump to object storage, all on systemd timers; plus an automated restore job.  
**Prove:**
- Restore deliberately deleted test files and verify their checksum.
- Fail one RAID disk: the server keeps running; replace the disk and watch the array rebuild.
- Grow a logical volume and its filesystem while the app keeps writing.
- The automated restore job restores the latest backup into a scratch VM and database, runs a test query, and alerts if anything fails.
- Delete the application's data and restore it within the RTO you set; record the actual time and data loss.
- Show that the restic password is stored separately from the backups, because losing it means losing every backup.

#### VM-07. Migrate repeatable server setup from Bash to Ansible 🏠
**Learn:** inventory, roles, templates, handlers and idempotency.  
**Build:** Convert part of the workstation/server configuration into Ansible roles.  
**Prove:** First run applies changes; second run is clean; configuration drift is repaired. Make it a full **server baseline** that turns three fresh VMs into production-ready servers with one playbook: users, groups, SSH keys and sudo rules; package updates with reboots one server at a time (`serial`); firewall and SELinux settings; chrony time sync and DNS resolvers; templates with handlers that restart a service only when its config changes; secrets in Ansible Vault; `--check --diff` to preview changes; and Molecule tests for each role.

### Linux internals

#### VM-08. Linux performance and failure troubleshooting lab 🏠
**Learn:** the USE method (utilisation, saturation, errors) for CPU, memory, disk and network; load average vs CPU use; `top`/`htop`, `vmstat`, `mpstat`, `pidstat`, `iostat`, `sar` (with sysstat history), `free`, `ss`, `lsof`, `strace`, `perf` (with a flame graph), `dmesg`/`journalctl -k`, `df -i`, `tcpdump`, `tc netem`; containing a bad process with systemd limits (`MemoryMax`, `CPUQuota`).  
**Build:** A small set of scripts (or an Ansible role) that injects one fault at a time on a test VM, plus `stress-ng` and `fio` for load.  
**Prove:** For each scenario, write symptom → commands → evidence → root cause → fix:
1. One runaway CPU process, versus a high load average that is really I/O wait.
2. A memory leak ending in an OOM kill: find it in the kernel log and name the process that was killed.
3. Disk I/O saturation (`%util` and `await` in `iostat`).
4. "Disk full" when `df -h` looks fine: inode exhaustion from millions of tiny files (`df -i`).
5. A deleted log file still held open and filling the disk (`lsof +L1`).
6. "Too many open files" from file-descriptor exhaustion (`ulimit`, `LimitNOFILE`).
7. Zombie processes, and the parent that isn't reaping them.
8. Added latency and packet loss with `tc netem`, seen as retransmits in `ss` and `tcpdump`.
9. A slow program explained by its syscalls (`strace -c`) and its hot functions (`perf`).

Finally, contain a noisy process with `MemoryMax`/`CPUQuota` and show the rest of the box stays healthy. (Pairs with OPS-10 for chaos experiments and postmortems.)

#### VM-09. Linux networking from scratch: namespaces, bridges, NAT and WireGuard 🏠
**Learn:** network namespaces as tiny hosts, veth pairs as cables, a Linux bridge as a switch; `ip addr`, `ip route` and IP forwarding; nftables (stateful filtering with conntrack, and masquerade NAT); DNS on Linux (`resolv.conf`, systemd-resolved, dnsmasq); MTU; WireGuard tunnels; `tcpdump` on each hop.  
**Build:** On one or two VMs: three namespaces acting as `web`, `app` and `db` subnets joined through a router namespace and a bridge; NAT to the internet for `app` only; nftables allowing only web→app→db; dnsmasq for names; then a WireGuard tunnel joining two such networks on two VMs.  
**Prove:**
- `app` reaches the internet only through NAT (the masqueraded source address shows in `tcpdump`); `db` has no internet; `web` can't reach `db` directly.
- Replies pass without an explicit rule because the filter is stateful; turn off `ip_forward` and routing stops.
- Across WireGuard, hosts on both sides reach each other, the wire shows only encrypted UDP, and the tunnel re-handshakes after a peer restarts; reproduce an MTU problem (large packets fail across the tunnel) and fix it.
- Map each piece to its cloud version: namespace ≈ host in a subnet, router and its routes ≈ VPC route table (F-20), masquerade ≈ NAT gateway, nftables ≈ security groups and NACLs (F-21), WireGuard ≈ site-to-site VPN (F-24), bridge and veth ≈ Docker's bridge network and many Kubernetes CNIs.

#### VM-10. Build a container by hand from Linux primitives 🏠
**Learn:** what a container really is: an ordinary process with namespaces (pid, mount, uts, ipc, net, user), cgroups v2 limits (`memory.max`, `cpu.max`, `pids.max`), a root filesystem switched with `pivot_root` (and why `chroot` isn't enough), OverlayFS layers (lower, upper, work, just like image layers), Linux capabilities and dropping them, seccomp filters, and user namespaces for rootless containers as Podman uses them; how runc/crun and containerd assemble the same pieces from an OCI spec.  
**Build:** With `unshare`, `ip netns`, writes to the cgroup filesystem and `mount -t overlay`, run a shell from an extracted Alpine root filesystem in its own namespaces, with a veth into the bridge from VM-09, memory and pids limits, and capabilities dropped.  
**Prove:**
- Inside, `ps` shows the shell as PID 1 and nothing from the host; changing the hostname doesn't touch the host's.
- Writes land only in the upper directory; the lower layer stays untouched.
- Going over `memory.max` OOM-kills inside that cgroup only; a fork bomb stops at `pids.max`.
- `ping` fails once `CAP_NET_RAW` is dropped; a seccomp profile blocks a chosen syscall.
- Run the same thing with `podman run`, open its generated OCI spec, and point out the same namespaces, cgroup limits, capabilities and seccomp settings. (The base under F-02's images and the K8S track's requests and limits.)

### Fleets and delivery without Kubernetes

#### VM-11. Highly available web tier without Kubernetes: HAProxy and keepalived 🏠
**Learn:** HAProxy at layer 4 and layer 7 (frontends, backends, health checks, balancing algorithms, sticky sessions, connection draining, retries), TLS termination at the load balancer, the stats page and runtime API, graceful reloads; keepalived and VRRP (a virtual IP that moves between two load balancers, priorities, health-check scripts, split-brain); why this is the work an ALB or NLB does for you.  
**Build:** Two load-balancer VMs with keepalived sharing one virtual IP and HAProxy terminating TLS, in front of two app VMs running the app as a systemd service (VM-03), all configured by Ansible (VM-07).  
**Prove:**
- Requests alternate across the app servers; stopping one makes HAProxy mark it down within its check interval with no failed requests.
- Draining a server through the runtime API lets in-flight requests finish before maintenance.
- Powering off the active load balancer moves the virtual IP to the backup within seconds (measure the gap with a `curl` loop), and it moves back afterwards.
- Blocking VRRP traffic between the pair causes split-brain (both claim the IP); fix it.
- Reloading HAProxy's config drops no connections.

(Cloud versions: HAProxy ≈ ALB or Ingress, the keepalived virtual IP ≈ the load balancer's built-in high availability, health checks ≈ target-group health.)

#### VM-12. CI/CD to Linux servers: rolling deploys with automatic rollback 🏠
**Learn:** building one versioned artifact in CI (a tarball, package or image) and promoting that same artifact; reaching private servers from CI safely: a runner inside the network, a pull-based agent, or short-lived SSH certificates over WireGuard or Tailscale, never a long-lived private key stored as a secret; Ansible rolling deploys (`serial`, `max_fail_percentage`, taking a node out of HAProxy with `delegate_to`, a `uri` health check with retries, putting it back); release directories with a `current` symlink so rollback is instant; restarting the systemd service; approval gates (F-10).  
**Build:** The HA tier from VM-11, and a GitHub Actions workflow that tests, builds and stores the artifact, then after approval runs an Ansible playbook that deploys one server at a time.  
**Prove:** A good release rolls through both servers with zero failed requests in a `curl` loop; a bad release fails the health check on the first server, the play stops, that server is switched back to the previous release, and the second server never receives it; rolling back by hand to any earlier version takes seconds; the deploy log shows who deployed which commit. (Compare with F-16 for Terraform, SL-02 for ECS and the K8S track's rolling updates.)

#### VM-13. Golden image factory with Packer 🔀
**Learn:** bake vs fry (what goes into the image versus what cloud-init does at boot); Packer templates in HCL with builders for QEMU or Proxmox locally and `amazon-ebs` for AMIs; the Ansible provisioner reusing VM-07's roles; hardening baked in and checked with VM-05's scan; image tests (Goss, InSpec or Testinfra) that must pass before publishing; versioning and naming; rebuilding when the base image updates; copying AMIs to other regions and sharing them across accounts (F-19); cleaning up old images and snapshots; launch templates or Terraform picking the latest image by tag or SSM parameter. EC2 Image Builder is the managed alternative.  
**Build:** One Packer build producing the same hardened image for Proxmox (or QEMU) and as an AMI, with tests before publish, run from CI on a schedule and on base-image updates; Terraform launches VMs and EC2 instances from it.  
**Prove:** A machine from the image boots ready (app user, agents, hardening) in under a minute, with cloud-init doing only the host-specific bits; a failing test (say, password SSH left on) stops the image being published; the Auto Scaling group in VM-14 picks up the new AMI through an instance refresh; a cleanup job deregisters old AMIs and deletes their snapshots; each image version has its scan report attached.

### EC2 on AWS

#### VM-14. EC2 fleet behind an ALB: launch templates, Auto Scaling and spot ☁️
**Learn:** launch templates and their versions (`$Default`/`$Latest`) instead of hand-filled launch forms; user data and how to debug it (`/var/log/cloud-init-output.log`); requiring IMDSv2; instance profiles instead of keys; Auto Scaling groups (min/desired/max, health checks from EC2 vs ELB, health-check grace period); target groups and ALB health checks; target-tracking scaling on CPU or request count; instance refresh for rolling updates; a mixed-instances policy (an on-demand base plus spot across several instance types, with capacity rebalancing) and the two-minute spot interruption notice.  
**Build:** In Terraform: a launch template (Ubuntu or Amazon Linux, IMDSv2 required, no key pair, SSM agent, user data that installs a tiny web app showing its hostname), an ASG across two AZs in the private subnets from F-20, an internet-facing ALB in the public subnets with a target group health check on `/health`, and security groups that only let the ALB reach the instances (F-21).  
**Prove:**
- Refreshing the ALB URL shows different hostnames; terminating an instance by hand gets it replaced and re-registered.
- A load test (k6 or `hey`) makes the target-tracking policy add instances, and they scale back in afterwards.
- Publishing launch-template version 2 and starting an instance refresh replaces instances in batches without failed requests; a deliberately broken version 2 fails its health checks and the refresh stops (or rolls back with auto-rollback on).
- With an on-demand base of 1 and the rest spot, simulate a spot interruption (AWS Fault Injection Service) and watch the ASG replace the capacity.
- On the instance, a metadata request without an IMDSv2 token (`curl http://169.254.169.254/latest/meta-data/`) is refused, while one with a token works.
- **One ALB fronts several apps:** listener rules send `/app1/*` and `/app2/*` (or `app1.` and `app2.` host names) to two different target groups, HTTP redirects to HTTPS, a header or query-string rule sends testers to a new version, and anything unmatched gets a fixed 404 from the ALB itself.
- **You hear about trouble before users do:** CloudWatch alarms on the ALB's 5xx count and `UnHealthyHostCount` notify through SNS, and a CloudWatch Synthetics canary checks the public URL every few minutes; break the app and watch both fire.

(Separate from K8S-21, which scales EKS nodes; this is the plain-VM version many production apps still run on.)

**What EC2 doesn't measure for you:** EC2's built-in metrics have no memory or disk usage, so install the **CloudWatch agent** (through SSM, configured from Parameter Store) to publish memory, disk and process metrics; alarm on disk above 85% and memory above 90%, and have the alarm trigger an SSM Automation or Lambda that clears a known-safe cause (rotates and deletes old logs) or replaces the instance; fill the disk on purpose and watch it fixed with no one logging in.

#### VM-15. Patch and operate an EC2 fleet without SSH: Systems Manager at scale ☁️
**Learn:** what each Systems Manager tool is for: Session Manager (a shell with no open port, no key and every session logged), Run Command (one command on many instances chosen by tag, with **rate control**: how many at once and how many failures before it stops), **Patch Manager** (patch baselines that auto-approve patches N days after release, `Scan` vs `Install`, reboot options, a compliance report), **Maintenance Windows** (patching only in an agreed time slot), State Manager (keep a setting true, e.g. the CloudWatch agent always installed), Inventory (what software and versions run where), Default Host Management Configuration (instances managed without an instance profile) and OpsCenter (a failed run becomes a ticket-like OpsItem). In-place patching suits long-lived servers; an Auto Scaling group should get a freshly baked image instead (VM-13), because a replaced instance loses its in-place patches.
**Build:** In Terraform: four or so long-lived instances in the private subnets (F-20) with no SSH port and no key pair (F-21), tagged `env=dev` and `env=prod`; a patch baseline that approves security patches after 7 days; maintenance windows that patch dev first and prod a few days later, 25% of instances at a time and stop after one failure; a State Manager association for the CloudWatch agent (OPS-06); Inventory synced to S3 and queried with Athena; Session Manager logs to CloudWatch Logs; EventBridge turning failed patch runs into OpsItems and a Slack message.
**Prove:**
- Leave an old, vulnerable package on one instance: the scan reports it non-compliant, the window installs the patch, and the compliance report turns green.
- A pre-patch step that fails on purpose on the first prod instance stops the window there; the other prod instances are left untouched, and an OpsItem appears.
- Uninstall the CloudWatch agent by hand: State Manager puts it back on its next run.
- One Athena query answers "which instances still run OpenSSL older than X?" from Inventory.
- Every Session Manager session, and every command typed in it, is in the logs with the person's identity; port 22 is closed everywhere.
- Patch the Auto Scaling fleet (VM-14) the right way: rebuild the image and do an instance refresh, not an in-place patch.

(The AWS-managed counterpart of VM-05's CIS remediation and VM-07's Ansible runs.)

#### VM-16. EBS volumes: mount, resize, snapshot and restore ☁️
**Learn:** volume types (gp3 vs gp2, io2) and setting gp3 IOPS and throughput separately from size; volumes live in **one AZ**; formatting (`mkfs -t xfs`), mounting, and a persistent `/etc/fstab` entry by **UUID** with `nofail`; growing a volume online (modify the volume, then `growpart` + `xfs_growfs` or `resize2fs`, because the filesystem doesn't grow by itself); volumes can be grown but never shrunk; snapshots (incremental, stored regionally) and restoring them in another AZ or region; EBS encryption by default; Data Lifecycle Manager snapshot policies.  
**Build:** One instance with an extra encrypted gp3 volume, mounted at `/data` through `/etc/fstab`; a DLM policy taking daily snapshots with 7-day retention; all in Terraform.  
**Prove:**
- After a reboot the volume is still mounted (and without the `fstab` line it isn't).
- Grow the volume from 20 to 30 GB: `lsblk` shows 30 GB but `df -h` still shows 20 until `growpart`/`xfs_growfs` runs.
- Write files, snapshot, write more, restore the snapshot as a new volume in a **different AZ**, attach it to a second instance and see only the files from before the snapshot.
- Trying to attach the original volume to an instance in another AZ fails.
- The DLM policy creates and expires snapshots on schedule; once encryption by default is on, a volume created without asking for encryption comes out encrypted anyway.

(Pairs with OPS-18, where Velero snapshots Kubernetes volumes; this is the EC2-level mechanism underneath.)

**Shared files for a fleet:** EBS belongs to one instance in one AZ, so for files every instance must see (uploads, a shared web root) mount **EFS** on all the Auto Scaling instances from VM-14, across AZs, encrypted, through mount targets in each subnet and a security group allowing NFS only from the instances; show a file written on one instance appearing on the others, and an instance in a second AZ reading it.

#### VM-17. Secure managed PostgreSQL on Amazon RDS ☁️
**Learn:** managed DB networking, secrets, backups and security-group boundaries.  
**Build:** Small RDS database reachable only from an approved application.  
**Prove:** Authorized app connects; laptop/public access fails; validate a snapshot/restore plan.

**Make it survive failure:** run it **Multi-AZ**, force a failover (reboot with failover) and measure how long the app's connections fail before they reconnect to the same endpoint; add a read replica and send read-only queries there. Let RDS manage the master password in **Secrets Manager** with automatic rotation, show the app keeps working through a rotation because it re-reads the secret, and compare with IAM database authentication (short-lived tokens instead of a password).

**Undo a bad DELETE:** with automated backups on, run a `DELETE` without a `WHERE` at a recorded time, then use **point-in-time restore** to a moment just before it (PITR always creates a *new* instance; it never rewinds the existing one), copy the lost rows back and record how much data was lost and how long it took; compare with restoring last night's snapshot. Then find a deliberately slow query (a missing index under load) with Performance Insights (now part of CloudWatch Database Insights), add the index and show the load drop.

#### VM-18. Central traffic inspection: Gateway Load Balancer vs AWS Network Firewall ☁️
**Learn:** the third load balancer type: a Gateway Load Balancer (GWLB) doesn't serve an app, it sends a VPC's traffic through a fleet of inspection appliances (firewalls, IDS) and back; GENEVE encapsulation on UDP 6081 and why the appliance must decapsulate and return packets; a GWLB endpoint service in a security VPC and GWLB endpoints in workload VPCs; **route tables do the steering** (app subnet `0.0.0.0/0 → GWLB endpoint`, and the return route for the app CIDR also through the endpoint, so traffic is symmetric); appliances scaled in an ASG behind the GWLB's target group; how this differs from security groups (per-instance allow rules), WAF (HTTP requests at the edge) and NLB/ALB (serving apps). AWS Network Firewall as the managed option, which uses GWLB underneath and gives stateful rules such as a domain allow-list.  
**Build:** In Terraform: a workload VPC with a private app subnet, a GWLB-endpoint subnet and a NAT/public subnet; a security VPC with a GWLB whose target group holds a small appliance ASG (Linux running a GENEVE tunnel handler such as AWS's `aws-gateway-load-balancer-tunnel-handler`, plus `iptables` rules); routes so the app's outbound internet traffic goes app → GWLB endpoint → appliance → back → NAT → internet. Then replace the appliances with AWS Network Firewall and a domain allow-list for the same egress path.  
**Prove:**
- `tcpdump -i any udp port 6081` on the appliance shows the app instance's traffic arriving encapsulated; an `iptables` drop rule on the appliance blocks the app's `curl` to one site while others still work.
- Remove the return route for the app CIDR and show traffic breaks (asymmetric routing), then fix it.
- Stop the appliance and watch the GWLB target go unhealthy and the app's traffic stop; a second appliance in the ASG keeps it flowing.
- With Network Firewall, `curl` to an allow-listed domain works and to any other domain is dropped, visible in the firewall's alert logs.
- Record the hourly cost of GWLB, its endpoints and the Network Firewall endpoint, and destroy everything at the end.

(Mostly relevant to platform and security teams running a shared egress or inspection VPC; K8S-44 covers HTTP-level protection with WAF.)

### Moving on to containers

#### VM-19. Monolith-to-container migration playbook 🏠
**Learn:** dependency inventory, migration risk, config/secrets externalization and cutover planning.  
**Build:** Package a simple legacy app without rewriting it, document rollback and startup requirements.  
**Prove:** Compare behavior and data persistence before versus after migration.

## Part 2 — Track 2: Kubernetes and EKS

The most flexible and most widely transferable target; most labs run locally on kind before EKS.

### Kubernetes core

#### K8S-01. Build a multi-node local Kubernetes playground 🏠
**Learn:** kind nodes, cluster contexts, kubectl inspection and CNI basics.  
**Build:** Small multi-node kind cluster.  
**Prove:** Schedule test pods to separate nodes and confirm cross-node connectivity.

#### K8S-02. Deploy a small microservices app with Kubernetes primitives 🏠
**Learn:** Deployments, Services, selectors, ConfigMaps, namespaces and internal DNS.  
**Build:** A 3–5-component app (e.g. Instavote); use Sock Shop **only** if you want a larger challenge.  
**Prove:** Frontend uses service names rather than IPs; a pod restart preserves availability.

#### K8S-03. Pod probes and graceful zero-downtime shutdown 🏠
**Learn:** readiness/liveness/startup probes, `preStop` and termination grace periods.  
**Build:** Rolling update of a tiny slow-starting API with real health checks.  
**Prove:** Deliberately break startup timing, then tune probes to avoid failed requests.

#### K8S-04. HPA from CPU and memory metrics 🏠
**Learn:** Metrics Server, requests, HPA behavior and scaling stabilization.  
**Build:** Small API with HPA; generate CPU load.  
**Prove:** Replicas rise under load and drop when load stops. Also install the **Vertical Pod Autoscaler** in recommendation-only mode (`updateMode: "Off"`) and compare its suggested requests with what you set; then explain why VPA in `Auto` mode and an HPA should not both act on the same CPU/memory metric (they fight: VPA resizes the pods while HPA counts them). Make the scaled-out replicas **survive losing a zone**: add `topologySpreadConstraints` across `topology.kubernetes.io/zone`, compare `whenUnsatisfiable: ScheduleAnyway` (pods still schedule, possibly lopsided) with `DoNotSchedule` (pods wait rather than pile into one zone), and show where each replica lands as the HPA scales up.

**More drills:** delete metrics-server and watch the HPA show `<unknown>` and do nothing (the most common "my HPA doesn't scale" cause); scale on a real application metric such as requests per second through Prometheus Adapter; set the scale-down stabilisation window to 0 and watch replicas thrash on spiky load, then restore it.

#### K8S-05. Event-driven Kubernetes autoscaling with KEDA 🔀
**Learn:** queue depth and non-CPU metrics.  
**Build:** RabbitMQ plus one queue worker, scale with KEDA.  
**Prove:** Add messages → worker replicas scale; drain queue → scale down.

**More drills:** scale a consumer to zero when the queue is empty (`minReplicaCount: 0`) and measure the cold-start delay of the first message; pre-scale for a known busy window with the cron scaler; find the HPA that KEDA created for you, edit it by hand and watch KEDA put it back; then chain it to node scaling: a queue flood makes KEDA add pods that don't fit, and Karpenter (K8S-21) adds nodes for them.

**Absorb an order spike on EKS (SQS + KEDA + Karpenter):**
- **The before-and-after:** first, an API that sends the confirmation email inline, scaled by a CPU-based HPA. A k6 spike of thousands of orders times out and loses orders before the HPA reacts. Then the API only writes the order to SQS and returns `202 Accepted`, and KEDA scales email workers on the queue length (say, 50 messages per pod). Record the response times, lost orders and time to drain the queue both ways.
- **KEDA needs its own AWS access:** the SQS scaler reads the queue length with `sqs:GetQueueAttributes`. Give KEDA (or the workload, through a `TriggerAuthentication`) an IAM role through Pod Identity (F-18). With the role missing, KEDA's logs show AccessDenied, and the workers never scale.
- **Spare capacity for spikes:** run low-priority placeholder pods (the `pause` image with a negative-priority `PriorityClass`) that reserve room on warm nodes. Real workers evict them and start in seconds, while Karpenter (K8S-21) adds a node for the evicted placeholders. Measure time-to-first-processed-message with and without them.
- **Scale-in without losing or doubling work:**
  - On `SIGTERM`, a worker stops taking messages and finishes its current one. `terminationGracePeriodSeconds` and the queue's visibility timeout are both longer than the longest job.
  - Use a ScaledJob instead of a ScaledObject when each message is a long task.
  - Kill a worker mid-message on purpose: the message reappears and is processed once, because an idempotency key stops a second email.
  - A malformed message goes to a dead-letter queue after three tries (as in SL-04) instead of blocking the queue.
- **Scale back down:** once the queue is empty, workers drop to zero and Karpenter consolidates away the empty nodes.

#### K8S-06. Run a stateful workload using StatefulSet and PVC 🏠
**Learn:** StatefulSet identities, headless Services, PVC/PV and storage classes.  
**Build:** One MongoDB/MySQL instance with a PVC.  
**Prove:** Data survives pod deletion and rescheduling within the storage's supported constraints.

#### K8S-07. Network-backed volumes on local Kubernetes 🏠
**Learn:** NFS/Longhorn and differences from local disk and EBS.  
**Build:** Install a network-backed StorageClass, bind a PVC and move a pod between nodes.  
**Prove:** Data remains available after an appropriate node/pod failure (subject to storage replication configuration).

#### K8S-08. Namespace multi-tenancy with RBAC, quotas and NetworkPolicy 🏠
**Learn:** least-privilege RBAC, quota, limit ranges and workload isolation.  
**Build:** Separate namespaces for two teams; implement access and traffic restrictions.  
**Prove:** Forbidden API requests and pod connections fail, allowed ones succeed.

#### K8S-09. Virtual Kubernetes clusters for tenant isolation 🏠
**Learn:** vcluster, isolation trade-offs and resource administration.  
**Build:** Run one virtual cluster inside a host cluster.  
**Prove:** Tenant's view of cluster resources is isolated while sharing underlying compute.

#### K8S-10. Bare-metal LoadBalancer Services with MetalLB 🏠
**Learn:** bare-metal L2 address advertisement and `Service type: LoadBalancer`.  
**Build:** Local Kubernetes with MetalLB and one externally reachable test service.  
**Prove:** LoadBalancer gets an IP reachable on the configured network.

#### K8S-11. Cilium eBPF networking and Hubble observability 🏠
**Learn:** CNI replacement, eBPF datapath and flow visibility.  
**Build:** Cilium-enabled disposable cluster, Hubble UI/CLI and cross-node traffic.  
**Prove:** Trace allow/deny events and identify source/destination workloads.

#### K8S-12. Layer-7-aware Kubernetes traffic policy 🏠
**Learn:** ordinary NetworkPolicy versus Cilium L7 HTTP filtering.  
**Build:** Allow one HTTP path/method while rejecting another.  
**Prove:** Allowed `GET` succeeds, forbidden request blocked; capture policy evidence.

#### K8S-13. Compare alternative Kubernetes distributions 🏠
**Learn:** kubeadm/k3s/Talos-like platform operational differences.  
**Build:** Run one alternate distribution in a disposable lab.  
**Prove:** Compare installation, upgrades, security and networking against kind/EKS. (Optional investigation, not required for other projects.)

### Running and upgrading your own clusters

#### K8S-14. Run your own control plane: a Talos cluster from Terraform, and etcd operations 🏠
**Learn:** what a managed service like EKS hides: the control plane and etcd; Talos Linux (immutable, API-driven, no SSH) configured only through `talosctl` and machine-config YAML; building VMs on Proxmox with the Proxmox Terraform provider and applying Talos machine configs with the Talos provider, one Terraform state per cluster (F-14) and a reusable cluster module; etcd membership, leader election and **quorum** (3 members tolerate losing 1); etcd snapshots and restores; replacing a failed control-plane node; changing node settings (a registry mirror, a kubelet flag) through machine config rather than by hand; teardown that leaves nothing orphaned.  
**Build:** A persistent 3-control-plane + 2-worker cluster from `terraform apply` with zero manual steps, then a smaller second cluster from the same module with different variables. Add a scheduled etcd snapshot shipped to object storage (MinIO or S3).  
**Prove:**
- `talosctl health` and `kubectl get nodes` show the cluster healthy; `talosctl etcd members` shows three members and one leader.
- Stop one control-plane VM: the cluster keeps working. Stop a second: the API can no longer write (quorum lost). Bring them back and watch quorum and writes return.
- Destroy a worker with Terraform and re-apply: it rebuilds and rejoins. Replace a control-plane node the same way without losing etcd data.
- Restore etcd from a snapshot onto a fresh control plane after a simulated total control-plane loss, and confirm the workloads' objects are back.
- Apply a bad machine-config change, watch the node reject it, and roll back through Terraform.
- `terraform destroy` the second cluster and confirm no VMs or disks are left in Proxmox; record how long destroy and rebuild take.

(Uses K8S-10's MetalLB and K8S-07's Longhorn for load balancers and storage; the managed equivalent is K8S-16 on EKS.)

#### K8S-15. Upgrade Kubernetes without downtime, on your own clusters and on EKS 🔀
**Learn:** the upgrade order (control plane first, then nodes, one minor version at a time) and the version-skew rules between the API server, kubelets and add-ons; finding APIs that the target version removes, in manifests, Helm releases and charts, with `pluto` or `kubent`; why workloads need several replicas, PodDisruptionBudgets that allow at least one eviction, and graceful shutdown (K8S-03) to survive node drains; Talos upgrades (`talosctl upgrade-k8s`, then `talosctl upgrade` for the OS, one control-plane node at a time to keep etcd quorum); EKS upgrades (the managed control-plane upgrade, then add-ons such as VPC CNI, CoreDNS and kube-proxy at compatible versions, then node groups, Karpenter (K8S-21) or Auto Mode (K8S-22) nodes); backups before you start (etcd snapshot from K8S-14, Velero from OPS-18); upgrading non-prod first and rehearsing on a throwaway cluster; a written runbook with pre-checks, validation gates and rollback triggers.  
**Build:** Upgrade the Talos cluster from K8S-14 by one minor version, then an EKS cluster, each following a runbook you write first; drive the order across clusters (non-prod, validate, then prod) from Git (K8S-53).  
**Prove:**
- The deprecation scan flags a manifest using a removed API before the upgrade, and you fix it first.
- A PodDisruptionBudget with `minAvailable` equal to all replicas makes a node drain hang forever; fix the budget and finish the drain.
- During each upgrade a `curl` loop against a multi-replica app shows no failed requests; a single-replica app shows the outage it causes.
- Upgrading two Talos control-plane nodes at once puts etcd quorum at risk; one at a time keeps it healthy.
- On EKS, an add-on left at an old version is caught by your post-checks and upgraded.
- Make one cluster fail partway through and resume from where it stopped without redoing the others; then hand the runbook to yourself a week later and run it cold, fixing anything unclear.

### EKS on AWS

#### K8S-16. Run EKS from Terraform with managed node groups ☁️
**Learn:** EKS control plane, IAM node role, subnets, add-ons and node groups.  
**Build:** Minimal EKS cluster with a managed node group and core add-ons.  
**Prove:** Nodes register, CoreDNS works and a test pod reaches Ready. Put the node group in **private** subnets (reached through NAT or the endpoints from F-22). Add a **Fargate profile** for one namespace and note what changes: each pod gets its own micro-VM, so DaemonSets don't run there, EBS volumes can't be mounted (EFS can), load balancers must use `target-type: ip`, and a pod with no matching profile stays Pending. Decide who installs what: cluster add-ons (EBS CSI, Pod Identity Agent, Load Balancer Controller, ExternalDNS) go in from Terraform as EKS add-ons or through the Helm provider, in a **separate state** from the cluster itself (a provider configured from a cluster created in the same apply breaks on the first run and on cluster replacement), while application workloads are left to GitOps (K8S-50).

#### K8S-17. Use Kubernetes ServiceAccount IAM with IRSA ☁️
**Learn:** OIDC federation, IAM role trust, namespace/service-account scoping.  
**Build:** One pod that reads a specific S3 object through IRSA.  
**Prove:** Authorized pod succeeds; another ServiceAccount is denied.

#### K8S-18. Give a pod S3 access with EKS Pod Identity ☁️
**Learn:** Pod Identity Agent, IAM role trust and service-account association.  
**Build:** One simple pod reads an S3 object with temporary AWS credentials, no static keys.  
**Prove:** Authorized pod succeeds and unauthorized pod fails; inspect the role association. **Separate from IRSA because the identity mechanism differs.**

#### K8S-19. Dynamically provision EBS volumes for EKS pods ☁️
**Learn:** EBS CSI driver, IAM, StorageClass, PVC, RWO and AZ constraints.  
**Build:** One EKS pod with a dynamically created EBS volume.  
**Prove:** Data survives pod replacement; test zone or multi-attach limitations. Grow a volume while the app runs (`allowVolumeExpansion: true` on the StorageClass, then a bigger PVC request) without losing data. Then solve the case EBS can't: several pods on different nodes and AZs (and Fargate pods) **sharing** the same files, using EFS with the EFS CSI driver, once with a static volume and once with dynamic provisioning through access points; show writes from one pod are visible in the others.

#### K8S-20. Keep EKS stateless: move the app's data to AWS managed services ☁️
**Learn:** why a cluster that holds no data is easy to rebuild, upgrade or replace; choosing a managed service per dependency: RDS (relational), DynamoDB (key-value), ElastiCache/Valkey (cache and sessions), SQS or Amazon MQ (queues); connecting pods to them safely: Pod Identity per service account (K8S-18) for services that use IAM (DynamoDB, SQS), credentials from Secrets Manager through ESO or the Secrets Store CSI Driver (K8S-46) for services with passwords (RDS, MQ), security groups that admit only the app (F-21), private subnets and endpoints (F-22); a Helm values switch between in-cluster dependencies for dev and managed ones for prod (K8S-24); the data layer in its own Terraform state, separate from the cluster (F-14).  
**Build:** The AWS retail-store sample app (`ui`, `catalog`, `carts`, `checkout`, `orders`). Run it first with its in-cluster dependencies (MySQL, a local DynamoDB, Redis, PostgreSQL and RabbitMQ as pods), then move each one to its managed equivalent, created by Terraform in a data layer that reads the VPC and cluster outputs from their own states:

| Service | In-cluster | Managed | How the pod authenticates |
|---|---|---|---|
| `catalog` | MySQL | RDS for MySQL | Password from Secrets Manager, mounted by the Secrets Store CSI Driver |
| `carts` | DynamoDB Local | DynamoDB table | Pod Identity role allowed on that one table |
| `checkout` | Redis | ElastiCache (Redis or Valkey) | Network only (security group); add AUTH/TLS as a stretch |
| `orders` | PostgreSQL + RabbitMQ | RDS for PostgreSQL + **SQS** | DB password from Secrets Manager; Pod Identity role allowed on that one queue |

Switch `orders` from RabbitMQ to SQS by configuration only (its messaging provider setting), and give the RDS endpoints stable in-cluster names with an `ExternalName` Service so the apps' config doesn't change between environments. Each service gets its own service account and role.  
**Prove:**
- Destroy and recreate the whole EKS cluster; the app comes back with all its data.
- Each service's role reaches only its own table or queue: from a throwaway pod using the `carts` service account, `aws dynamodb scan` on the carts table works and `aws sqs send-message` to the orders queue is denied; a client pod per service (mysql, psql, redis-cli, aws cli) checks each connection.
- Placing an order puts a message on SQS (visible in the queue metrics) instead of RabbitMQ, and stopping `orders` lets messages queue up and drain when it returns.
- The databases accept connections only from inside the VPC via their security groups, and never from the internet. The course allows the EKS **node** security group, which lets every pod on those nodes in; tighten it with security groups for pods (or NetworkPolicy, K8S-08) so only the owning service can connect.
- Reboot the RDS instance with Multi-AZ failover and show the app reconnects on its own.
- Compare the monthly cost of the managed services with running the same dependencies in the cluster (K8S-06, OPS-16), and note what you no longer have to back up and patch.

#### K8S-21. Node scaling and cost controls with Cluster Autoscaler or Karpenter ☁️
**Learn:** node provisioning, pending pods, spot/on-demand capacity and cost trade-offs.  
**Build:** EKS node capacity that grows when pod requests exceed resources.  
**Prove:** Unschedulable pod triggers capacity; removing workloads releases it. **Use one node autoscaler at a time.** With Karpenter, run separate NodePools for on-demand and spot (several instance types and AZs), and handle **spot interruptions** properly: Karpenter's interruption queue (SQS fed by EventBridge) drains the node before it's reclaimed, and PodDisruptionBudgets keep enough replicas up; simulate an interruption (AWS Fault Injection Service) and show no requests fail. Also show consolidation replacing under-used nodes with fewer, cheaper ones.

**On the homelab:** the same NodePool model runs on Proxmox with `karpenter-provider-proxmox`, which creates real VMs from a template for pending pods (spot isn't implemented there, so practise spot on EKS); mis-reference the VM template to see the "requirements filtered out all instance types" error, and cap the NodePool's `limits` below peak to see pods stay Pending even with Karpenter running.

#### K8S-22. EKS Auto Mode: let AWS run the nodes and core add-ons ☁️
**Learn:** what Auto Mode takes over compared with K8S-16 and K8S-21: node provisioning (a managed Karpenter with built-in `general-purpose` and `system` NodePools), load balancing (its own ALB/NLB controller, `IngressClass` with controller `eks.amazonaws.com/alb` and `IngressClassParams`, not the self-installed Load Balancer Controller), block storage (a StorageClass with provisioner `ebs.csi.eks.amazonaws.com`), and node OS patching (nodes are replaced at most every 21 days); what it doesn't do (metrics-server still has to be added; no SSH or custom AMIs on its nodes); custom NodePools with a `NodeClass`, capacity types, instance categories, both CPU architectures, `expireAfter`, consolidation and a **CPU limit that caps spend**; the Auto Mode management fee on top of EC2; account **service quotas** (On-Demand and Spot vCPU limits) as the hidden ceiling on scaling.  
**Build:** An Auto Mode cluster from Terraform or `eksctl` with a pinned Kubernetes version, metrics-server as an add-on, one extra NodePool for burst traffic (small spot and on-demand instances, amd64 and arm64, a CPU limit, `WhenEmptyOrUnderutilized` consolidation), and an app (several services with HPAs and PDBs) exposed through an Auto Mode Ingress with an ACM certificate and two hosts sharing **one** ALB through an IngressClassParams group.  
**Prove:**
- With no node groups and no controllers installed, the Ingress gets an ALB and a PVC gets an EBS volume.
- A k6 load test makes the HPAs add pods and Auto Mode add nodes from the burst pool (including Graviton when the images are multi-arch, F-02); when the load stops, consolidation removes them.
- At the NodePool's CPU limit, extra pods stay Pending instead of buying more nodes.
- Hit the account's vCPU quota on purpose (or check it first with Service Quotas), see the pods Pending and the launch errors, and request an increase.
- Compare with K8S-16 + K8S-21: what you no longer install and upgrade, what you can no longer customise, and the fee per node.

#### K8S-23. See and cut Kubernetes cost: OpenCost, right-sizing and scale-down 🔀
**Learn:** why the AWS bill alone can't tell you which team or service costs what inside a shared cluster; cost allocation by namespace, label and workload with OpenCost (or Kubecost), using the nodes' real prices; requests versus actual usage as the main source of waste, and VPA's recommendations (K8S-04) to right-size; namespace quotas and limit ranges (K8S-08) to stop over-requesting; scaling non-production namespaces to zero outside working hours with kube-downscaler (or KEDA's cron scaler); spot capacity for workloads that can tolerate interruption (K8S-21, K8S-22); idle node capacity and consolidation; tagging cloud resources so the AWS side lines up with the cluster side (F-27).  
**Build:** OpenCost on a cluster running several namespaces (teams or services) with deliberately oversized requests; a weekly cost report per namespace; right-sized requests from VPA's recommendations; kube-downscaler on the dev namespaces; a spot node pool for the non-critical workloads.  
**Prove:** The report shows which namespace costs most and how much of it is unused requests; after right-sizing, nodes consolidate and the cluster's hourly cost drops (record before and after); the dev namespaces go to zero overnight and come back in the morning; a non-critical workload runs on spot and survives an interruption; a quota stops a namespace from requesting more than its share. (Works on a homelab with assigned prices; the real numbers come from EKS.)

### Packaging: Helm and Kustomize

#### K8S-24. Create reusable Helm charts for multiple environments 🏠
**Learn:** templates, values, versioning, upgrades and rollback; `version` vs `appVersion`; release names in resource names; release namespace vs object namespace.  
**Build:** Helm chart for a tiny API, with a base `values.yaml` plus small dev/stage/prod override files layered with `-f`. Use `.Release.Name` for names and `.Release.Namespace` (not a namespace value) for namespaces; install with `--namespace <env> --create-namespace`.  
**Prove:** `helm template` yields the expected differences and upgrades do not hand-edit manifests. Install a second copy (`app-test`) beside the first without name collisions. Upgrade, then `helm rollback` and show in `helm history` that the rollback became a **new** revision. `helm list -A` shows each release in its own namespace, not `default`. Make the chart decide **per environment** which optional pieces exist: dev gets no Ingress, no HPA and one replica; prod gets an Ingress, an HPA and a PodDisruptionBudget; and each environment's extra environment variables come from a list in its values file. Show with `helm template` that each environment renders only the objects it should (the conditionals and loops are the means, not the point).

#### K8S-25. Helm lifecycle hooks and chart tests 🏠
**Learn:** `pre-install`/`pre-upgrade`/`post-upgrade` hooks, `hook-weight`, `hook-delete-policy`, `helm test`, and why hook resources are not part of the release.  
**Build:** Add a `pre-upgrade` Job (e.g. dump a small PostgreSQL to a volume or object store) and a `templates/tests/` Pod that calls the API's health endpoint.  
**Prove:** A failing hook Job blocks the upgrade and the old version keeps serving; `helm test` passes on a healthy release and fails when the endpoint is broken; old hook Jobs are cleaned up by the delete policy. (Mechanism lab; the expand/contract migration discipline itself stays in OPS-17.)

#### K8S-26. Recover from a failed Helm upgrade 🏠
**Learn:** `--atomic`, `--wait`, `--timeout`, release state stored as `helm.sh/release.v1` Secrets, `helm get values/manifest`, the `helm diff` plugin, and releases stuck in `pending-upgrade`.  
**Build:** Ship an upgrade with a broken readiness probe or a bad image tag, first without and then with `--atomic --wait`.  
**Prove:** Without `--atomic` the release is `failed` and needs a manual rollback; with it Helm rolls back on its own. Interrupt an upgrade (Ctrl-C) to leave it `pending-upgrade`, then recover it without uninstalling. Use `helm diff upgrade` to show the change before applying it. Then protect data from a mistaken `helm uninstall`: mark the database PVC (or a Secret) with `helm.sh/resource-policy: keep`, uninstall with `--keep-history`, and show the data survives, the old release history is still readable, and a reinstall picks the volume back up.

#### K8S-27. CI tests for a Helm chart 🏠
**Learn:** `helm lint`, schema validation of rendered output (`kubeconform`), template unit tests (`helm-unittest`), `chart-testing` (`ct lint`/`ct install`) on a throwaway kind cluster, and `values.schema.json`.  
**Build:** A GitHub Actions job for the chart from K8S-24: lint → render + kubeconform → unit tests → `ct install` on kind; add a `values.schema.json` that rejects bad input.  
**Prove:** A template typo, a manifest with an invalid field, a wrong `replicaCount` type and a chart change without a `version` bump each turn the PR red. (Shows that `helm lint` alone does not validate against the Kubernetes API.)

#### K8S-28. Consume and upgrade a third-party Helm chart safely 🔀
**Learn:** repo/OCI sources, pinning `--version`, `helm show values`, keeping overrides in Git, reviewing RBAC/CRDs before install, and Helm's rule that CRDs in `crds/` are installed once and **never upgraded**.  
**Build:** Install a real chart (e.g. Traefik, cert-manager or kube-prometheus-stack) at an older pinned version with a small values file, then upgrade it one minor version.  
**Prove:** Rendered output was reviewed before install; `helm diff` shows the upgrade's changes; demonstrate the CRD-upgrade gap and how the vendor tells you to apply CRDs. (Chart-consumption focus; monitoring itself stays in OPS-01.)

#### K8S-29. Shared library chart and umbrella chart for several services 🏠
**Learn:** `type: library` charts, named templates (`define`/`include`) for shared labels, names and Deployment/Service skeletons, `dependencies:` in `Chart.yaml`, `helm dependency update`, `Chart.lock`, subchart values scoping, `global:` values, `condition:`/`tags:` to switch subcharts on or off, and `import-values`.  
**Build:** A library chart with shared helpers, consumed by two or three tiny service charts; an umbrella chart that depends on those service charts (plus one public dependency such as Redis) with one values file per environment.  
**Prove:** A label change made once in the library appears in every service after a version bump and `helm dependency update`; `global.imageRegistry` reaches all subcharts while a service-specific value reaches only its own; a `condition:` flag removes one subchart from the render; the library chart cannot be installed on its own. Add two more ways to standardise: an organisation **starter** (`helm create --starter`) so every new service chart begins with the team's labels, probes and security context; and two copies of the same dependency under different `alias` names (e.g. a cache Redis and a queue Redis) configured separately. Note the trade-off: one umbrella release means one shared upgrade/rollback for all services.

#### K8S-30. Kustomize base and overlays for multiple environments 🏠
**Learn:** the Kustomize counterpart to K8S-24: a `base/` with environment-neutral manifests, `overlays/<env>/kustomization.yaml` that set `namespace`, `replicas`, `images` (`newName`/`newTag`), labels and patches (strategic-merge and JSON 6902 `op: add`, e.g. adding `imagePullSecrets`), `configMapGenerator` hash suffixes, `kubectl kustomize` / `kustomize build`, and Kustomize rendering Helm charts (`helmCharts`).  
**Build:** The same tiny API as K8S-24, deployed from one base with dev/staging/prod overlays (different namespace, replica count and image tag), plus one patch that only prod gets.  
**Prove:** `kustomize build` for each overlay shows only the intended differences; changing a `configMapGenerator` value rolls the pods (new hash) while editing a plain ConfigMap does not; the base contains nothing environment-specific. Write a short note on when you'd pick this over the Helm chart from K8S-24.

### Ingress, HTTPS and service-to-service security

#### K8S-31. One Ingress routes several apps by hostname and path 🏠
**Learn:** Ingress vs controller, `Host`, `Prefix`/`Exact`, default routes and path preservation.  
**Build:** Three tiny HTTP echo apps and one local Ingress controller (Traefik; avoid the community ingress-nginx, which has been retired).  
**Prove:** Route requests for two hostnames and multiple paths, show how unknown paths/hosts behave. Apply the Ingress before installing the controller and see the ADDRESS stay empty (an Ingress is only data until a controller acts on it). **Merges both files' basic routing projects.**

#### K8S-32. Gateway API: the successor to Ingress 🏠
**Learn:** why Gateway API replaces Ingress (the community ingress-nginx is retired, and Ingress has no standard for TLS passthrough, header matching, traffic splitting or team boundaries); the role split: `GatewayClass` (platform), `Gateway` (cluster operator: listeners, ports, certificates), `HTTPRoute`/`TLSRoute` (app teams); `allowedRoutes` and `ReferenceGrant` for cross-namespace use; listener `tls.mode: Terminate` vs `Passthrough`; cert-manager issuing Gateway certificates from an annotation; migrating existing Ingress objects (e.g. with `ingress2gateway`).  
**Build:** On kind, install Envoy Gateway. One `Gateway` in an `infra` namespace with an HTTPS listener terminating a cert-manager certificate (from K8S-39); app teams in `shopping` and `admin` attach their own `HTTPRoute`s for host/path routing; add an HTTP→HTTPS redirect route and a weighted 90/10 split between two versions of one service. Then add a second listener in `Passthrough` mode with a `TLSRoute` (experimental channel) to an app pod that holds its own certificate. Convert the Ingress from K8S-31 to Gateway API and compare.  
**Prove:** Routing matches the old Ingress; the `admin` team can't attach a route to the Gateway until `allowedRoutes` permits its namespace; a route pointing at a Service in another namespace fails until a `ReferenceGrant` exists; `openssl s_client` shows the Gateway's certificate on the Terminate listener and the pod's certificate on the Passthrough listener; the 90/10 split is visible over 100 requests. (Local counterpart to K8S-38's "NLB TCP 443 → in-cluster gateway", and the routing layer the later TLS labs can reuse.)

#### K8S-33. AWS API Gateway vs Kubernetes Gateway API: the same app three ways ☁️
**Learn:** two tools with almost the same name that solve different problems: **AWS API Gateway** manages how *consumers* reach your APIs (authentication, throttling, API keys and usage plans, stages, API monitoring) and can front Lambda as well as private services; the **Kubernetes Gateway API** (K8S-32) defines how traffic reaches *applications inside the cluster* (host and path routing, weighted canaries, mirroring, cross-namespace routes) and needs a controller (Envoy Gateway here; AWS's own ALB/NLB implementation in Auto Mode, K8S-22, is the AWS-native option). A **VPC Link** lets a public API Gateway endpoint reach a private ALB or NLB, so nothing in the cluster is exposed directly. HTTP APIs vs REST APIs: HTTP APIs are cheaper and have a native JWT authorizer; REST APIs add API keys, per-client usage plans, request validation, response caching and direct WAF attachment. API keys identify a client for quotas but are **not** authorisation, and usage-plan limits are best-effort, not hard caps.
**Build:** Three small services (`/products`, `/orders`, `/payments`) on one EKS cluster (K8S-16), exposed three ways with Terraform for AWS and Argo CD (K8S-50) for Kubernetes:
- **A — API Gateway only:** an HTTP API → VPC Link → an **internal** ALB from an Ingress with three path rules; `GET /products` public, `/orders` and `POST /payments` behind a Cognito JWT authorizer (SL-04); rate and burst throttling; CloudWatch access logs.
- **B — Gateway API only:** Envoy Gateway behind an internet-facing NLB with TLS; HTTPRoutes for path- and host-based routing, a 90/10 split between `product-v1` and `v2`, request mirroring to a test service, a cross-namespace route with a ReferenceGrant, and JWT and rate limiting through Envoy's own policies.
- **C — Both:** Envoy's Service becomes an **internal** NLB; API Gateway reaches it through a VPC Link and keeps authentication, throttling and the public endpoint, while HTTPRoutes keep routing and canaries; security groups make the NLB reachable only from the VPC Link; CloudWatch for the API layer, Prometheus for Envoy (OPS-01).
- **REST API side experiment:** two API keys on "free" (5 req/s, 1,000 a month) and "premium" (50 req/s, 100,000 a month) usage plans.

**Prove:**
- In A, `/products` works without a token, `/orders` returns 401 without one and 200 with a valid JWT, a burst returns 429, and the internal ALB can't be reached from the internet.
- In B, the 90/10 split is visible over 100 requests and mirrored requests reach the test service without affecting responses.
- In C, change the canary from 90/10 to 50/50 by editing only the HTTPRoute: the API Gateway config, the customer's URL and authentication stay exactly the same, which is the point of splitting the layers.
- The free key hits its throttle and quota while the premium key keeps working.
- Diagnose each failure by finding the responsible layer first: 401 (issuer, audience or expired token), 429 (throttling), 504 (integration timeout or slow backend), VPC Link unavailable, unhealthy NLB targets, an HTTPRoute not accepted (its status conditions), a Gateway with no address (controller or load-balancer provisioning), a 404 (hostname, path, or the API stage prefix being forwarded), a canary not splitting (weights), and customers bypassing API Gateway (a backend left public).
- Write a one-page "when to use which": Lambda APIs and paid external APIs → API Gateway (REST for usage plans); EKS routing and canaries → Gateway API; public APIs over private EKS services → both, only when both layers earn their cost.
- Reuse one cluster for all three, delete load balancers between phases, and destroy API Gateway, VPC Links, Cognito and EKS at the end.

#### K8S-34. Shared ALB for multiple namespaces and teams ☁️
**Learn:** AWS Load Balancer Controller IngressGroup, rule order, target groups and IP targets.  
**Build:** Two Ingress objects owned by different namespaces sharing one ALB; one fixed-response 404.  
**Prove:** Inspect listener rules and target-group Pod IPs; delete one Ingress without deleting the shared ALB. **Distinct from local routing because cross-team ALB sharing is the focus.**

#### K8S-35. Public HTTPS with Route 53, ACM and ALB ☁️
**Learn:** DNS delegation/Alias, certificate validation, TLS handshake, listener 443, HTTP→HTTPS redirect.  
**Build:** One public test app, domain, ACM certificate, ALB Ingress.  
**Prove:** `curl -I` shows redirect; `openssl s_client` shows served certificate; inspect healthy targets. Replace the hand-made Alias record with **ExternalDNS**: give it a role (Pod Identity, K8S-18) that can change records in **one** hosted zone only, a `--domain-filter`, and the TXT ownership registry; show that adding a host to an Ingress (or the `external-dns.alpha.kubernetes.io/hostname` annotation on a LoadBalancer Service) creates the record, deleting it removes the record, and records it didn't create are left alone. Break it by requesting the ACM certificate in the wrong region (ACM certificates are regional and must be in the ALB's region) and read the failure in `kubectl describe ingress` events and the controller logs.

#### K8S-36. Debug AWS Load Balancer Controller failures ☁️
**Learn:** reconciliation, IngressClass, TargetGroupBinding, subnet discovery, target readiness and logs.  
**Build:** One test Ingress; deliberately misconfigure class, Service name, scheme, health checks and subnet tags (in a disposable environment). Also create a `Service type: LoadBalancer` with no `loadBalancerClass: service.k8s.aws/nlb` and see the legacy in-tree provider build the wrong kind of load balancer; and enable pod readiness gates (`elbv2.k8s.aws/pod-readiness-gate-inject: enabled`) so a rolling update waits for ALB health.  
**Prove:** Create a symptom→check→fix runbook using events, logs and AWS target health.

#### K8S-37. Compare ALB termination with ALB-to-pod HTTPS re-encryption ☁️
**Learn:** TLS termination, HTTP backend default, second TLS hop, health-check protocol and SSL policy.  
**Build:** One app behind ALB; capture HTTP backend traffic, then switch backend to HTTPS.  
**Prove:** Re-run packet capture; browser TLS 1.1 fails under stricter policy; explain why backend certificate identity isn't validated by ALB.

#### K8S-38. NLB TLS listener versus TCP passthrough ☁️
**Learn:** L4 TCP forwarding, NLB TLS termination, real TLS passthrough and differences from ALB.  
**Build:** Expose one app twice: NLB terminates TLS with ACM; NLB forwards TCP 443 to an in-cluster TLS proxy (the Gateway from K8S-32).  
**Prove:** Inspect the certificate each endpoint serves and show why NLB cannot route by URL path. Check which client IP the backend sees in each mode, then fix it with client IP preservation or proxy protocol v2. Give the NLB fixed public IPs with one Elastic IP per subnet (`service.beta.kubernetes.io/aws-load-balancer-eip-allocations`), the thing an ALB can't do and a partner's firewall allow-list often needs; then make a second NLB `internal` and show it's only reachable from inside the VPC. Answer the claim "an NLB with a TLS listener protects us from web attacks" (it doesn't: TLS is encryption; request inspection is WAF's job, see K8S-44).

#### K8S-39. Manage in-cluster TLS using cert-manager 🏠
**Learn:** Issuer/ClusterIssuer, Certificate, Secret, self-signed CA and RBAC.  
**Build:** Install cert-manager, issue a local CA-signed cert and attach it to an Ingress.  
**Prove:** Verify cert chain with `curl --cacert`; restrict Secret access; ensure private keys are not in Git.

#### K8S-40. Automate Let's Encrypt certificates with DNS-01 and Route 53 ☁️
**Learn:** ACME Order/Challenge, DNS-01 versus HTTP-01, wildcard certificates and IAM.  
**Build:** cert-manager with Let's Encrypt **staging**, then production for a real test domain.  
**Prove:** Watch the TXT challenge, check Certificate Ready and prove renewal path; compare with ACM's key custody.

#### K8S-41. Certificate expiry and renewal incident drill 🔀
**Learn:** ACM-managed vs imported certificates, cert-manager renewals, stale serving processes and alerts.  
**Build:** Short-lived lab certificate (`duration: 1h`, the minimum, with a large `renewBefore`), observe Secret changes vs live cert; add reload/restart mechanism and an expiry alarm. Two apps use it: nginx with the Secret mounted via `subPath` (never updates) and the Gateway from K8S-32 (hot-reloads); force rotation with `cmctl renew`. Fix the bad one with a whole-Secret mount plus Stakater Reloader. Alerts: cert-manager's `certmanager_certificate_expiration_timestamp_seconds`, and a blackbox-exporter probe on `probe_ssl_earliest_cert_expiry`, which checks the certificate actually being *served*. ACM side: CloudWatch `DaysToExpiry` alarm, an EventBridge "approaching expiration" rule, an imported certificate that shows no managed renewal, and the DNS validation CNAME still present.  
**Prove:** Active endpoint presents the renewed cert; alert fires before expiry. The served serial (`openssl s_client … | openssl x509 -noout -serial`) differs from the Secret's on the `subPath` app until it's fixed; only the blackbox alert catches that case.

#### K8S-42. Manual mutual TLS for two services 🏠
**Learn:** server/client certs, CAs, authentication by certificate and mTLS failure cases.  
**Build:** One client and one NGINX-protected server with cert-manager-issued certificates.  
**Prove:** Correct client succeeds; missing, untrusted and expired client certs fail.

#### K8S-43. Service mesh traffic security and observability 🏠
**Learn:** automatic mTLS, service identities, traffic policy, retries and sidecar trade-offs.  
**Build:** Two tiny services using Linkerd **or** Istio.  
**Prove:** Observe mTLS between workloads and block unauthorized traffic; write sidecar vs sidecarless comparison.

#### K8S-44. Secure edge and ingress rate limiting 🔀
**Learn:** web-layer protections, ingress throttling and ALB/WAF responsibilities.  
**Build:** Rate-limit a single endpoint locally, optionally put AWS WAF in front of an ALB.  
**Prove:** Normal requests succeed, excessive/banned requests rejected; distinguish WAF from NLB/TLS.

### Secrets and policy

#### K8S-45. OpenBao secrets engine with Kubernetes authentication 🏠
**Learn:** secret engine, Kubernetes auth method, policies and pod secret injection.  
**Build:** Small OpenBao installation, Kubernetes auth role and one test app consuming a secret.  
**Prove:** Authorized ServiceAccount receives secret; unrelated ServiceAccount is denied.

#### K8S-46. ESO + AWS Secrets Manager + EKS Pod Identity ☁️
**Learn:** External Secrets Operator, Pod Identity Agent, IAM role trust and association, SecretStore/ClusterSecretStore, ExternalSecret and rotation behavior.  
**Build:** Put one mock DB credential in Secrets Manager; give **ESO** a narrowly scoped role via Pod Identity; sync it to a Kubernetes Secret; deploy one BusyBox app reading `DB_PASSWORD`. **The app itself gets no AWS role or keys.**  
**Prove:** ExternalSecret reports Ready; secret exists; app reads it. Rotate the AWS value, verify ESO refresh, and test the env-var restart limitation. Then deliver the same secret the other common way, the **Secrets Store CSI Driver** with the AWS provider, which mounts it as a file straight from Secrets Manager (optionally also syncing a Kubernetes Secret); compare who holds the AWS permission (the app's own service account here, ESO's there), whether a Kubernetes Secret exists at all, and how rotation reaches the pod. **This exact pattern is not duplicated by the OpenBao project.**

#### K8S-47. Encrypted secrets in Git: Sealed Secrets vs SOPS + age 🏠
**Learn:** why a plain Secret (base64, not encryption) must never be committed; Sealed Secrets (controller key pair, `kubeseal` encrypts with the public key, the controller decrypts in-cluster; strict/namespace-wide/cluster-wide scopes); SOPS with age keys (encrypt only `data`/`stringData` values, `.sops.yaml` creation rules, decrypting in Argo CD via KSOPS or a plugin); and how both differ from K8S-45/K8S-46, where the secret never enters Git at all.  
**Build:** Store the same three secrets both ways: an Argo CD repository credential (SSH deploy key for a private GitOps repo), a Docker Hub read-only token as an `imagePullSecret`, and an app password. Argo CD syncs them from Git.  
**Prove:**
- The committed files are unreadable without the key; Argo CD clones the private repo and pods pull the private image using only what's in Git.
- A SealedSecret renamed or moved to another namespace fails to decrypt under strict scope.
- **DR trap:** a SealedSecret only works on the cluster whose controller sealed it. Delete the controller's key (or use a fresh cluster), show everything fails, then restore from a backed-up key. Back up the key the same way you'd back up an age key.
- Rotate the deploy key and the registry token and show what has to be re-sealed or re-encrypted.

(Tie-in: SOPS + age is the workstation standard here, so this lab is also where you decide whether Sealed Secrets earns a place next to it.)

#### K8S-48. Admission policy as code using Kyverno 🏠
**Learn:** enforce non-root pods, block privileged containers and restrict image sources.  
**Build:** Install Kyverno and define two or three policies.  
**Prove:** Compliant workload passes and deliberately unsafe YAML is rejected.

**More drills:** sign images with Cosign in CI and add a Kyverno `verifyImages` rule so only signed images from your registry are admitted, first in report-only mode and then enforced (enforcing before everything is signed blocks your own deploys, the classic rollout mistake); deliver the policies to every cluster from Git through an ApplicationSet (K8S-53), then push a too-strict policy and roll it back fast.

#### K8S-49. Runtime threat detection with Falco 🏠
**Learn:** runtime signals, suspicious shell activity and incident notification.  
**Build:** Install Falco and trigger a safe sample suspicious command in a test container.  
**Prove:** Alert identifies the pod, action and time.

### GitOps and progressive delivery

#### K8S-50. Argo CD GitOps self-healing and multi-environment promotion 🏠
**Learn:** desired-state GitOps, Application, drift repair and dev→prod values. (App-of-apps is its own lab: K8S-52.)  
**Build:** Argo CD syncs a simple Helm app from Git with separate environment config.  
**Prove:** Manual replica change is reverted; a Git revert restores the previous version. Show that `helm list` is empty for the Argo-managed app (Argo renders the chart, it does not create Helm releases) and that a manual `helm upgrade`/`rollback` against it is undone by the next sync. Close the loop from code to cluster with the simplest pattern, CI writing the new tag to Git (the step Kargo, K8S-54, and Image Updater, K8S-55, later replace): the build workflow from F-08 pushes `sha-<commit>` to ECR and commits that tag into the environment's values file in the gitops repo, using a token or deploy key that can write **only** to that repo. Prove the traps are handled: the tag commit doesn't re-trigger the build (a separate gitops repo avoids it; with app and config in one repo, use path filters or commit with `GITHUB_TOKEN`, which starts no new run); two builds finishing together don't lose one update (rebase and retry, plus a `concurrency` group, F-13); and deploying by `latest` is shown failing, because the values file never changes so Argo CD sees nothing new. A good app for this is the AWS retail-store sample, one service at a time.

#### K8S-51. Argo CD AppProject guardrails and project RBAC 🏠
**Learn:** why the `default` project is fully permissive; `AppProject` `sourceRepos`, `destinations` (server + namespace wildcards such as `app1-*`), `clusterResourceWhitelist`/`namespaceResourceWhitelist` (allow-list = implicit deny for everything else) and blacklists, API groups (`""` for core, `apps`, `rbac.authorization.k8s.io`); project `roles` with policies `p, proj:<project>:<role>, applications, <get|sync|update|delete|*>, <project>/*, allow`, bound to SSO `groups`; project-scoped tokens for CI; why Kubernetes RBAC can't restrict Argo CD actions such as sync, prune or rollback; and the separate platform-config repo that owns AppProjects.  
**Build:** A `platform-config` repo holding one `AppProject` for a two-tier app (frontend + backend config repos, one namespace pattern, only Deployment/Service/ConfigMap/Secret and Namespace allowed) with a read-only role and an admin role mapped to SSO groups (e.g. Authentik via OIDC), plus a local test account. Two Applications reference the project. Lock down `default` so nothing can deploy through it.  
**Prove:** All of these are rejected **before** sync: an Application pointing at an unlisted repo, one targeting a namespace outside `app1-*`, and a PV + PVC committed to an allowed repo ("not permitted in project"). The read-only user sees the apps but is denied sync; a user in neither group sees nothing; a project token can sync this project's apps only. Bonus trap: show that `selfHeal` reverts drift on tracked resources but does **not** delete a resource created by hand with `kubectl`; only prune removes things that were removed from Git. **Separate from K8S-08:** that lab restricts Kubernetes API access, this one restricts what GitOps itself may deploy and who may operate it.

#### K8S-52. App-of-apps: one parent Application for a whole product 🏠
**Learn:** the app-of-apps **pattern** (no new CRD: a parent `Application` whose source directory contains child `Application` manifests); sync order parent → children → Kubernetes objects; where child manifests live (each component's config repo vs one gitops repo, and what that means for who can change what); multi-source Applications (`sources:`); sync options `CreateNamespace=true`, `PruneLast=true`, `ApplyOutOfSyncOnly=true`; ordering children with sync waves; and the `resources-finalizer.argocd.argoproj.io` finalizer that makes deleting an Application delete its workloads.  
**Build:** A `product1-gitops` repo with one root Application that points at the child Applications for a frontend and a backend (each child in its own AppProject from K8S-51, not `default`). Only the root is applied by hand; Argo CD creates the children, and the children create the Deployments/Services and their namespace.  
**Prove:**
- Applying only the root creates both children and their workloads, and the namespace is created by `CreateNamespace`.
- With `selfHeal` on the root, `kubectl delete app product1-frontend -n argocd` brings the child back. Measure the gap: the finalizer deletes the frontend's pods first, so the "self-healed" delete is still a short outage.
- Break the backend image tag and look at the root. By default the root still shows **Healthy**, because Argo CD (1.8+) doesn't assess health for `Application` resources. Add the `argoproj.io/Application` health customization and show that the root now turns Degraded. (The video claims one green root means the whole product is healthy, which is only true after this change.)
- Removing a child manifest from Git with `prune` on the root deletes that child *and* its workloads. Show how to remove a child safely (remove the finalizer first, or set `Prune=false` on it).
- Use sync waves so the backend child is synced and healthy before the frontend child starts.
- Security: anyone who can push to the root's repo can create Applications. Put the root in a project that may create only `Application` objects, and make sure children can't pick a more permissive project.

**Separate from K8S-50** (one Application, drift and promotion). ApplicationSets, which generate Applications from templates per cluster or environment, are the next lab: K8S-53.

#### K8S-53. ApplicationSets: one definition for many clusters and environments 🔀
**Learn:** what an `ApplicationSet` is (it generates `Application`s the way a Deployment generates Pods; it never deploys workloads itself, so debug it first, then the generated apps); `generators` (how many apps, for whom) vs `template` (what each app looks like); the list, cluster (label selector), git directory (`{{ .path.path }}`, `{{ .path.basename }}`, `exclude`), git files and matrix generators; `goTemplate: true` with `goTemplateOptions: ["missingkey=error"]`; registering a second cluster with Argo CD; cluster Secrets (`argocd.argoproj.io/secret-type: cluster`) and the labels the cluster generator reads; what `argocd cluster add` really does (creates an `argocd-manager` ServiceAccount with **cluster-admin** on the target, using *your* kubeconfig credentials); and when to choose which generator.  
**Build:** Two clusters: 🏠 two kind clusters, or ☁️ two small EKS clusters in different regions, with Argo CD on one of them (`in-cluster`) managing both. One config repo. Register the second cluster **declaratively** as a cluster Secret with `env`/`region` labels (credentials kept out of Git via SOPS or ESO, not `argocd cluster add` typed by hand); on EKS use the `awsAuthConfig` IAM-role method and an access entry rather than a long-lived token. Then do the same app five ways, in order: a list generator (two regions), a cluster generator (`selector.matchLabels: app=app1`), a git directory generator (`envs/*` → dev/stage/prod), a git files generator (`clusters.yaml`), and a matrix generator (directories × clusters = 6 apps). Every generated app uses a fixed AppProject from K8S-51.  
**Prove:**
- Each generator produces exactly the expected app names, destinations and namespaces (`kubectl get applicationsets,applications -n argocd`, then the workloads on both clusters).
- Labelling a newly registered cluster creates its app with no YAML change; removing the label removes the app. Adding or deleting a directory does the same for the git directory generator.
- A template that uses an undefined key fails with `missingkey=error`; find the reason in the ApplicationSet `status.conditions` and controller logs, not in the app.
- **Blast-radius trap:** deleting the ApplicationSet deletes every generated app, and with the resources finalizer, all their workloads on every cluster (the video treats this as a convenience). Repeat with `syncPolicy.preserveResourcesOnDeletion: true` and show the workloads survive the delete. Separately, set `syncPolicy.applicationsSync: create-update` and show that removing an entry from the generator (a label, a directory, a line in `clusters.yaml`) no longer deletes that app.
- **Security:** whoever can edit `clusters.yaml` or create a directory can choose a destination. Show that hard-coding `project` in the template (not templated from the file) plus the project's destination allow-list blocks a malicious entry.
- **Local trap:** the second kind cluster's kubeconfig points at `127.0.0.1`, which Argo CD inside the first cluster cannot reach. Use the node container's IP on the shared Docker/Podman network.
- ☁️ Destroy both clusters at the end and record the cost.

(Later generators such as Pull Request, SCM Provider and Merge, and Progressive Syncs (rolling an ApplicationSet change cluster by cluster), are good extensions. Separate from OPS-20, which is about regional *failover*; this lab is about *managing* many clusters from Git.)

**Fleet drills:** roll a change out cluster by cluster (Progressive Syncs, or one ApplicationSet per wave) and stop after the first cluster when it goes wrong; provision a brand-new cluster (K8S-14), register it, and watch it converge to the full fleet state with no manual deploys; register a cluster with a label that excludes it from one ApplicationSet and debug why that app is missing there.

#### K8S-54. Continuous promotion with Kargo on top of Argo CD 🏠
**Learn:** why promotion is its own job (CI builds artifacts; Argo CD only *reads* Git and syncs; the dev → stage → prod hand-off usually lives in brittle CI scripts that bump tags); Kargo's model: **Warehouse** (subscribes to image registries, Git repos and Helm/OCI charts, with selection rules such as semver constraints, tag regexes or "newest build"), **Freight** (an immutable bundle of artifact *versions* that move together, e.g. image `1.2.4` + config commit `f90…` + chart `0.3.1`), **Stage** (any promotion target: an environment, a region, a cluster or one app) and **subscriptions** (dev takes Freight from the Warehouse, later stages only take Freight already verified upstream); promotion steps (`git-clone` → `kustomize-set-image` / `yaml-update` / `helm-update-chart` / `helm-template` → `git-commit` → `git-push` or `git-open-pr` + `git-wait-for-pr` → `argocd-update`); verification with Argo Rollouts `AnalysisTemplate`s; auto-promotion; soak time; rollback by promoting older Freight; and the rendered-manifests pattern (one branch or folder of final YAML per stage).  
**Build:** On kind: cert-manager, Argo CD, Argo Rollouts (for analysis) and Kargo installed from Helm, all in Git. One app with a CI-built image (from F-08) and a GitOps repo with Kustomize overlays or Helm values per stage. One Kargo Project with a Warehouse watching the image (semver `>=1.0.0`) **and** the config repo's release tags, and three Stages, dev → staging → prod. Each Stage updates its own folder and calls `argocd-update` on its Argo CD Application (annotated `kargo.akuity.io/authorized-stage: <project>:<stage>`, without which Kargo may not touch it). Dev auto-promotes; staging needs a verification (an AnalysisTemplate that curls the health endpoint or reads a Prometheus error rate); prod goes through `git-open-pr` + `git-wait-for-pr`, so a human merge is the gate. Kargo's Git credential is a write token scoped to the GitOps repo **only**.  
**Prove:**
- **The config-and-code drill from the video:** release an image `1.2.4` that needs a new ConfigMap, plus the matching config change in the GitOps repo. Show that Freight only appears once **both** are tagged, and that promoting it carries both together. Promoting the image alone is what breaks the app.
- Pushing an untagged or out-of-range image creates no Freight.
- Dev updates on its own; staging runs the analysis and a deliberately failing check blocks Freight from reaching prod; prod waits until the PR is merged.
- Try to promote unverified Freight straight to prod: Kargo warns that it doesn't meet the criteria. Record when a hotfix override is acceptable and who may use it.
- Roll back by promoting the previous Freight; show the Git commit it makes and that `helm rollback`/`kubectl` were not used.
- Every promotion shows who started it, which Freight it used and what commit it made.
- Remove the `authorized-stage` annotation and show the promotion fails at `argocd-update`.

(Separate from F-10, where CI gates environments, and from K8S-56, which is a canary *inside* one stage; the two combine: Kargo promotes, Argo Rollouts does the canary. Compare with Argo CD Image Updater (K8S-55), which only bumps image tags in a single environment. Later extensions: a separate prod registry using Kargo's OCI copy/retag step, promotion windows, and fan-out stages per region from K8S-53.)

#### K8S-55. Argo CD Image Updater: `argocd` vs `git` write-back 🏠
**Learn:** decoupling CI (build and push only) from CD; Image Updater watching a registry and choosing tags by update strategy (`semver` with constraints such as `~0.1` or `0.3.x`, `newest-build`, `digest`, tag allow/ignore regexes); the two write-back methods: `argocd` (patches the live Application's `spec.source.kustomize`/`helm` parameters; nothing in Git) and `git` (commits a `.argocd-source-<app>.yaml` file next to the app's source path and lets Argo CD sync normally); registry credentials and polling intervals; Kustomize vs Helm sources. Configuration is annotations on the Application in older releases; newer releases move it to an `ImageUpdater` custom resource, so check which your version uses.  
**Build:** Image Updater installed from Helm (values in Git), watching one public and one private Docker Hub image. Two copies of the same app: one using `argocd` write-back, one using `git` write-back through an SSH deploy key with **write** access to the GitOps repo only (sealed or SOPS-encrypted per K8S-47). One Kustomize source (overlay from K8S-30) and one Helm source.  
**Prove:**
- Pushing `0.1.1` updates the app; pushing `0.2.0` is ignored by a `~0.1` constraint (read the updater logs to see why).
- **The DR drill from the video:** after several updates, delete and re-apply both Applications. The `argocd` write-back app comes back on the *original* tag from Git (the year-old version problem); the `git` write-back app comes back on the latest tag because it's in Git. This is why `git` write-back is the only real GitOps option.
- With `git` write-back, see the commit the updater made and confirm Argo CD only deployed after the normal refresh.
- The private image first fails with `ImagePullBackOff`, then works once the pull secret is in place; the updater separately needs its own registry credential before it can list tags.
- Two writers trap: with both CI and Image Updater set to bump the same tag, show the conflict and pick one owner.

(Simpler than Kargo in K8S-54: one image, one app, no stages or verification. Use it when an app just needs to track its latest patch build; use Kargo when versions must move through environments together.)

#### K8S-56. Progressive canary delivery and rollback 🏠
**Learn:** Argo Rollouts, measured traffic split, analysis and automated abort.  
**Build:** Two versions of a simple API behind a traffic router; 10% → higher percentages.  
**Prove:** Faulty canary fails a metric-based analysis and rolls back.

## Part 3 — Track 3: managed containers and serverless

Let AWS run the servers or the cluster: ECS on Fargate for containers, Lambda for functions, S3 + CloudFront for static sites. Very common in AWS-only companies.

### ECS on Fargate

#### SL-01. ECS on Fargate behind an ALB ☁️
**Learn:** the ECS model: cluster, task definition (CPU/memory, containers, `awsvpc` networking so every task gets its own ENI and security group), service (desired count, deployment settings, health-check grace period); the **task execution role** (pull from ECR, write logs, read secrets at start-up) vs the **task role** (what the app itself calls); Fargate vs the EC2 launch type and capacity providers, and Fargate Spot with an on-demand base; secrets injected from Secrets Manager or Parameter Store through `secrets:`; the `awslogs` log driver; ALB target groups with `ip` targets; service auto scaling (target tracking on CPU or `ALBRequestCountPerTarget`); ECS Exec for a shell (needs `enableExecuteCommand` and SSM permissions on the task role); tasks in private subnets reaching AWS through NAT or the endpoints from F-22.  
**Build:** In Terraform: an ECR repository holding an image built by CI (F-08), an ECS cluster, a task definition with one secret and CloudWatch logs, and a service of 2–6 tasks in private subnets behind an ALB in public subnets, with a capacity-provider strategy of `FARGATE` base 1 plus `FARGATE_SPOT`.  
**Prove:**
- Tasks register as IP targets and the ALB spreads requests across task IDs; stopping a task gets it replaced.
- Remove the secret permission from the **execution** role and the task fails to start with a `ResourceInitializationError` stopped reason; put it back.
- The app's call to S3 works only when the permission is on the **task** role; on the execution role alone it fails (the classic role mix-up).
- A load test scales the service out and back in.
- `aws ecs execute-command` opens a shell in a running task, and is refused when the flag is off.
- Fargate Spot tasks get a SIGTERM and two minutes' warning on interruption; set `stopTimeout` and show the app drains cleanly.
- Note the hourly cost against the EC2 fleet in VM-14 for the same capacity.

#### SL-02. Deploy to ECS from GitHub Actions: rolling, circuit breaker and blue/green ☁️
**Learn:** a pipeline that logs in with OIDC (F-09) to a role scoped to one service; build → push to ECR (immutable tags, digests) → render a new task-definition revision (`amazon-ecs-render-task-definition`) → deploy and wait for stability (`amazon-ecs-deploy-task-definition`); task-definition revisions as the rollback unit; rolling-update settings (`minimumHealthyPercent`, `maximumPercent`); the **deployment circuit breaker** with automatic rollback; blue/green deployments (ECS's built-in blue/green with a test listener and bake time, or CodeDeploy on older setups); deciding who owns the task definition so Terraform and the pipeline don't fight (Terraform ignores the image/revision, the pipeline owns it).  
**Build:** A GitHub Actions workflow for the app from SL-01 that deploys on merge to `main` after approval on the `prod` environment (F-10), with the circuit breaker on and a blue/green deployment configured.  
**Prove:** A good release rolls out with no failed requests; an image that fails its health check is rolled back automatically by the circuit breaker and the previous revision keeps serving; in blue/green, the new revision gets test-listener traffic first, then the switch, then a rollback during the bake time; a following `terraform plan` doesn't try to revert the pipeline's deploy.

#### SL-03. ECS microservices: Service Connect, service discovery and tracing ☁️
**Learn:** how ECS services find each other: Cloud Map DNS service discovery vs **Service Connect** (an ECS-managed Envoy proxy giving short names like `http://users:8080`, retries, timeouts and per-service metrics); App Mesh, which older guides use, is being retired, and Service Connect is its replacement; security groups between services (security group references, F-21); one task role per service; an AWS Distro for OpenTelemetry (ADOT) collector sidecar sending traces to X-Ray or an OTLP backend.  
**Build:** Three small services (frontend → users → notifications) in one Service Connect namespace; only the frontend sits behind the ALB; each service has its own task role and security group; an ADOT sidecar in each task.  
**Prove:** The frontend calls `users` by its short name; `users` isn't reachable from the internet; removing the security-group rule between them breaks the call; scaling `users` to three tasks spreads calls (Service Connect metrics); stopping a `users` task mid-load-test keeps the error rate low thanks to retries; one trace shows spans for every hop. Compare with Kubernetes Service DNS in K8S-02.

### Serverless

#### SL-04. Serverless API: Lambda behind API Gateway ☁️
**Learn:** Lambda basics (handler, execution role, memory/timeout, cold starts, CloudWatch log group); configuration through environment variables and secrets from SSM Parameter Store or Secrets Manager rather than hard-coded values; layers for shared dependencies; versions and aliases, and a weighted alias for a canary; function URLs (`AWS_IAM` vs `NONE` auth); API Gateway HTTP API vs REST API; a **JWT authorizer** that validates tokens from an OIDC provider (Authentik); stage throttling and usage limits; packaging and deploying with Terraform (or SAM).  
**Build:** A small Python API (two routes) as a Lambda with a layer and one secret read from Parameter Store, exposed through an HTTP API with a JWT authorizer pointed at an Authentik application, a throttling limit, and a `live` alias that API Gateway calls. All in Terraform.  
**Prove:**
- No token returns 401, a token with the wrong audience returns 401, a valid token returns 200.
- A k6 burst above the throttle limit gets 429s instead of overloading the function.
- Shift 10% of the `live` alias to a new version, watch both versions in the logs, then roll back by moving the alias.
- A function URL with `NONE` auth is reachable by anyone; switch it to `AWS_IAM` and unsigned requests are refused.
- Note the cold-start latency of the first request versus warm ones.

(The catalog's only non-Kubernetes app runtime; pairs with F-09 for deploying it from CI without keys.)

**Store data and sign users in the AWS way too:** back the API with a **DynamoDB** table (on-demand capacity, one table, a role allowed only that table's item actions) and put shared code in the layer; then, as an alternative to Authentik, create a **Cognito** user pool with an app client, a hosted sign-in page and `admin`/`staff` groups, and show an admin-only route refusing a staff user's token.

**No lost events:** make the consumer fail on one malformed message. For SQS → Lambda, set a redrive policy (`maxReceiveCount` 3) to a **dead-letter queue**, a visibility timeout of at least six times the function timeout, and partial batch responses (`ReportBatchItemFailures`) so one bad message doesn't make the whole batch retry; for asynchronous invokes (EventBridge or S3 events), set the retry count and an on-failure destination. Prove: the bad message ends up in the DLQ after three tries while good messages keep flowing; an alarm on the DLQ's message count above zero fires; after the fix, a redrive moves the message back and it succeeds; and because delivery is at least once, processing the same message twice doesn't create a second order (an idempotency key).

#### SL-05. CloudFront for static content ☁️
**Learn:** origin selection, CDN caching, invalidation and TLS at the edge; Origin Access Control (OAC) so CloudFront can read a **private** bucket through a bucket policy scoped to one distribution (`AWS:SourceArn`); the ACM certificate for CloudFront must be in **us-east-1**; Route 53 public hosted zone and registrar name-server delegation; the ACM validation CNAME (proves ownership) vs the Alias A record (sends visitors to CloudFront).  
**Build:** A static site with a custom domain, all in Terraform: private S3 bucket with Block Public Access on, CloudFront with OAC, redirect HTTP→HTTPS, `index.html` as default root object, ACM certificate in us-east-1 validated by DNS, and an Alias A record. Optional: AWS WAF on the distribution.  
**Prove:** Inspect cache response headers (`x-cache: Miss`, then `Hit`); modify an asset and invalidate its cache. The site works on `https://www.<domain>` while the direct S3 object URL returns 403; a second distribution not named in the bucket policy can't read the bucket; an ACM certificate requested in your usual region can't be attached. `terraform destroy` removes everything (record the hosted-zone and request costs).

**Make the WAF real:** attach a web ACL to the distribution with AWS managed rule groups (core rule set, known bad inputs, SQL injection), a rate-based rule per client IP and one geo rule; start every rule in **count** mode, read the WAF logs to see what it would block, then switch to block; show a scripted burst getting 403s while normal browsing works, and a SQL-injection-style query string blocked. Turn on CloudFront access logs, and note that Shield Standard protects every CloudFront distribution at no cost.

## Part 4 — Operations (every deployment target)

Observability, reliability, data and recovery. Most labs are written for Kubernetes but apply to all three tracks.

### Observability and SRE

#### OPS-01. Prometheus monitoring and Alertmanager 🏠
**Learn:** scrape targets, metrics, recording rules and alert notifications.  
**Build:** Monitor one app plus cluster/node metrics with Prometheus and Grafana.  
**Prove:** CPU/availability alert reaches Alertmanager under controlled load. Monitor a fleet of **plain Linux servers** too (VM-11's load balancers and app servers): node_exporter on each, the blackbox exporter checking that each service answers, and alert rules for a disk filling up (predict it with `predict_linear` before it's full), memory pressure, sustained high CPU and a stopped service; trigger each one with VM-08's fault scripts and follow the alert to the cause. On EKS, also turn on the CloudWatch Observability add-on (**Container Insights**) for the same cluster and compare: what it shows without any setup, what it costs per metric and log, and what you still need Prometheus for (custom app metrics, PromQL alerting rules, recording rules). Make the app **bring its own monitoring**: its Helm chart ships a `ServiceMonitor`, its `PrometheusRule` alerts and its Grafana dashboards (JSON in ConfigMaps picked up by the Grafana sidecar), so installing or upgrading the app also installs or updates how it's watched, and nothing is clicked together by hand in Grafana.

**More drills:** add Thanos (or another long-term store) so metrics outlive Prometheus's retention and several clusters can be queried together; create a high-cardinality label (a user ID on a metric), watch the series count explode and memory climb, then fix it.

**Central monitoring for both worlds:** provision the Linux servers with Terraform and install node_exporter with Ansible (VM-07); Prometheus finds them through **static** targets and through **EC2 service discovery** (`ec2_sd_configs` filtered by tag), while kube-prometheus-stack finds pods through `ServiceMonitor` and `PodMonitor`; recording rules precompute the expensive queries; Alertmanager routes by team and severity, groups related alerts, uses an **inhibition** rule so a node going down suppresses the alerts of every pod on it, and takes a silence for planned maintenance; every rule, route and dashboard lives in Git. Drill: a full disk, CPU saturation, memory exhaustion, a node that disappears, a pod in CrashLoopBackOff and an unreachable endpoint each fire one useful alert, not a storm.

#### OPS-02. Centralized logs for Kubernetes and Linux servers 🏠
**Learn:** log collection, labels, search and incident triage.  
**Build:** Fluent Bit → Loki/Grafana **or** OpenSearch/Kibana for one noisy test app.  
**Prove:** Search a request ID across pod restarts. Collect from **Linux servers** into the same Loki with Grafana Alloy: the systemd journal, Nginx access and error logs, and SSH authentication logs, with labels for host and service and a retention period; then investigate a failed release from VM-12 and a burst of failed SSH logins without logging in to any server. (Do not build two duplicate logging stacks unless explicitly comparing them.)

#### OPS-03. End-to-end observability with OpenTelemetry: why is it slow when every pod is healthy? 🏠
**Learn:** OpenTelemetry context propagation, spans and the trace waterfall; automatic vs manual instrumentation; the OpenTelemetry Collector: receivers, processors (batch, memory limiter, `k8sattributes` to add pod/namespace/node metadata) and exporters wired into pipelines per signal; OTLP over gRPC and HTTP; head vs tail sampling and what each costs you; structured logs that carry the trace ID; correlating metrics, logs and traces; debugging a collector that drops data.  
**Build:** Two or three APIs calling one another sending traces to Jaeger first; then the OpenTelemetry Demo ("Astronomy Shop") on Kubernetes, which is already instrumented in several languages, with the Collector sending traces to Jaeger, metrics to Prometheus and logs to OpenSearch, all viewed in Grafana. Use the demo's load generator and its built-in failure flags to cause problems on purpose.  
**Prove:** Locate the slow hop of one request using a trace ID. Then work each case from symptom to cause:
- **Slow checkout:** the trace waterfall shows which service and span adds the time.
- **Payment failures:** jump from the failing span to the logs with the same trace ID.
- **A spike in HTTP 500s:** found first in the request-rate and error-rate metrics, then narrowed with traces.
- **A slow database query:** visible as one long child span with the query attached.
- **Intermittent errors:** found by searching structured logs and traces for the failing attribute.
- **Telemetry that stops arriving:** debug the Collector pipeline (its own metrics, the `debug` exporter, a misconfigured endpoint) until data flows again.
- Switch from head to tail sampling that keeps every error trace and only a fraction of the rest, and show error traces are never lost.

On EKS, also run the AWS-managed version of the whole pipeline: the ADOT (OpenTelemetry) collector add-on sending traces to X-Ray, logs to CloudWatch and metrics to Amazon Managed Service for Prometheus, viewed in Amazon Managed Grafana; compare what you no longer operate with what it costs. (What you learn here carries over to Datadog, Dynatrace, New Relic and similar tools, which all accept OTLP. OPS-11 is the harder fault hunt on TeaStore or TrainTicket.)

#### OPS-04. Migrate to the Grafana LGTM stack without touching the apps: Loki, Grafana, Tempo, Mimir and Alloy 🔀
**Learn:** what changes and what doesn't when you swap observability backends: the apps keep their OpenTelemetry instrumentation, only collection and storage move; Grafana Alloy as one collector for metrics, logs and traces; Prometheus `remote_write` into Mimir (horizontally scalable, long-term storage in object storage); Kubernetes container logs into Loki (indexes only labels, unlike OpenSearch's full-text index); OTLP traces into Tempo (stores traces cheaply in object storage, queried by trace ID or TraceQL); PromQL, LogQL and TraceQL side by side; Grafana data sources provisioned as code; exemplars (from a metric spike straight to an example trace), service graphs, and trace-to-logs and trace-to-metrics links; push vs pull collection; running old and new backends in parallel and proving the new one is complete before switching off the old.  
**Build:** Take OPS-03's app and stack, deploy Loki, Tempo and Mimir with Helm (storing in MinIO locally, or S3), and point Alloy at them **alongside** the existing Prometheus, Jaeger and OpenSearch, so both stacks receive the same telemetry; then move dashboards and alerts over and retire the old stack.  
**Prove:**
- The same incident from OPS-03 is found in the new stack: a latency spike on a dashboard → an exemplar → the trace in Tempo → that trace's logs in Loki, without typing a single ID.
- A completeness check compares the old and new backends over the same hour (series counts, log line counts, trace counts) before anything is switched off.
- The same questions answered three ways: an error rate in PromQL, the matching error logs in LogQL, the slow spans in TraceQL.
- A free-text search that's instant in OpenSearch is slow in Loki, and a label query is the opposite; write down when each is the right tool.
- Turn off the old stack only after the check passes, and show nothing in Grafana broke.

#### OPS-05. A central observability platform for several EKS clusters ☁️
**Learn:** running observability as a shared platform: one central LGTM stack and lightweight collectors (Alloy) in every cluster; object storage (S3) with retention and lifecycle rules (F-26) as the long-term store; Pod Identity (K8S-18) so Mimir, Loki and Tempo reach S3 without keys; multi-tenancy (a tenant per cluster or team via the `X-Scope-OrgID` header) with per-tenant limits; TLS and authentication between collectors and the platform, plus NetworkPolicy around it; replication and running the write and read paths in high availability; collector queues, retries and backpressure so a platform outage doesn't lose data; cost controls (cardinality limits, dropping noisy logs, trace sampling); everything delivered by Terraform and Argo CD (K8S-53), with dashboards, alerts and collector config in Git; SLIs, SLOs and burn-rate alerts for the platform itself (OPS-08).  
**Build:** Terraform creates the VPC, a central EKS cluster, S3 buckets and IAM; Argo CD installs the LGTM stack there and Alloy in two or three workload clusters (dev, staging, prod), each sending as its own tenant. Practise locally first with several kind or Talos clusters (K8S-14) and MinIO to keep the bill small.  
**Prove:**
- Grafana shows all clusters, and a dev user can query only the dev tenant.
- Take the central stack down for ten minutes: collectors queue and retry, and nothing is lost once it returns.
- Break a collector's credentials, then remove Mimir's S3 permission, and find each failure from the platform's own metrics and logs.
- One cluster silently stops sending; an "absent data" alert catches it.
- A deploy that adds a high-cardinality label hits the tenant's series limit and is rejected instead of exhausting the platform.
- Double the ingest rate with a load generator and show the platform scales (or where it breaks).
- An application breaches its latency SLO and the burn-rate alert fires; a rolling upgrade of the platform drops no data.
- Record the monthly S3 and compute cost, then destroy the AWS side.

#### OPS-06. AWS-native observability for an EC2 app: CloudWatch logs, metrics and alarms ☁️
**Learn:** which metrics AWS gives you for free and which need the CloudWatch agent or the app itself (EC2 has CPU and status checks but no memory or disk; the ALB has request count, target response time, 5xx and unhealthy hosts; RDS has CPU, free memory, connections and free storage; the Auto Scaling group has desired vs in-service instances; error rate and latency come from the app); the CloudWatch agent installed through Systems Manager with its config in Parameter Store; CloudWatch Logs (log groups, log streams, **retention** set on every group so logs don't bill forever); Logs Insights queries; **metric filters** that turn log lines (say, HTTP 500s in the Nginx log) into metrics you can alarm on; dashboards, metric math (error rate = 5xx / requests) and SNS notifications.
**Build:** Reuse the EC2 fleet (VM-14) and RDS database (VM-17) from Terraform; ship Nginx access and error logs, system logs and app logs to CloudWatch Logs with retention; one dashboard per layer (ALB, instances, Auto Scaling group, RDS, app) plus alarms on the numbers that matter.
**Prove:** Work each incident from the dashboard and logs only, without logging in to a server:
- **CPU at 95%:** find which instance from the per-instance metrics.
- **A full disk:** caught only because the agent publishes disk usage.
- **Nginx stopped:** seen as unhealthy targets on the ALB, confirmed in the error log.
- **The app returns HTTP 500s:** the metric-filter alarm fires, and a Logs Insights query finds the failing endpoint and its stack trace.
- **Database connections climbing:** RDS `DatabaseConnections` and CPU show the bottleneck, and the app logs show the slow queries.

(The same ideas as Prometheus and Grafana in OPS-01, or Datadog, New Relic, Zabbix and ELK; only the service names change.)

#### OPS-07. AWS-native observability for EKS: Container Insights, control-plane logs, X-Ray and Application Signals ☁️
**Learn:** what each log answers, because they answer very different questions: EKS **control-plane logs** (API server, authenticator, scheduler, controller manager), the Kubernetes **audit log** (who did what to which object), container logs (what the app said) and **CloudTrail** (who called the AWS API, e.g. who changed the node group); the `amazon-cloudwatch-observability` add-on (Container Insights metrics for cluster, node, namespace, pod and container, plus container log collection) with its permissions through Pod Identity (K8S-18); collecting traces with OpenTelemetry/ADOT auto-instrumentation and sending them to **X-Ray** as the backend (rather than the legacy X-Ray SDK); **CloudWatch Application Signals** for a service map, request rate, errors, p50/p95/p99 latency and SLOs with error budgets; trace sampling to control cost; correlating logs with trace IDs.
**Build:** An EKS cluster from Terraform (K8S-16) with control-plane logging on for all five log types, the observability add-on, and three small services that call each other (or a subset of the retail-store app, K8S-20), instrumented with ADOT; Application Signals SLOs for availability and p95 latency; dashboards and alarms for saturation, failing workloads and app errors. Optionally add API Gateway, Lambda and DynamoDB (SL-04) to see serverless spans in the same trace.
**Prove:** Work each incident with AWS tools only:
- **OOMKilled container:** memory usage against its limit in Container Insights.
- **CrashLoopBackOff:** the restart count and the container's logs.
- **Pending pods:** Kubernetes events and node capacity.
- **CPU throttling:** container CPU against its limit.
- **A node failure:** node health and which workloads were affected.
- **An unauthorised Kubernetes API request:** found in the audit log with the identity that made it.
- **The app returns 502s:** ALB target health, the Service's endpoints and the pod logs.
- **"Placing an order takes five seconds":** the trace shows the slow database query in one service; a payment timeout shows as the failing downstream call; an intermittent 500 is found from one failed trace's ID in the logs.
- Lower the sampling rate and show trace volume (and cost) drop while errors are still captured; an Application Signals SLO burns its budget and alarms.

(The AWS-managed counterpart of OPS-01 to OPS-03.)

#### OPS-08. SLO dashboards and burn-rate alerting 🏠
**Learn:** SLI/SLO, error budget, multi-window alerts and incident priority.  
**Build:** Define availability and latency SLOs for one API with Prometheus/Grafana.  
**Prove:** Generated failures consume budget and trigger a burn-rate rule.

**More drills:** every paging alert carries a `runbook_url` annotation pointing at a real runbook; route alerts through Alertmanager to an on-call tool (a free PagerDuty or Opsgenie tier, or ntfy) with an escalation policy, leave a page unacknowledged and confirm it escalates; after a few weeks, audit the alerts and delete or fix every one that wasn't actionable.

#### OPS-09. Load test and identify the bottleneck 🏠
**Learn:** k6, latency percentiles, throughput and capacity limits.  
**Build:** k6 tests against an API with a small DB; compare before/after one tuning change.  
**Prove:** Capture p95, error rate and bottleneck diagnosis.

#### OPS-10. Chaos experiment and incident postmortem 🏠
**Learn:** failure injection, recovery hypotheses, evidence collection and blameless postmortems.  
**Build:** Kill a pod, disrupt network access or exhaust a test resource with Chaos Mesh or safe scripted faults.  
**Prove:** Record observed impact, recovery time, root cause and mitigation.

**More drills:** try LitmusChaos alongside Chaos Mesh; drain a node unannounced and check PDBs and anti-affinity behave; then run a **GameDay**: a scheduled job injects a failure you don't know in advance, and you find and fix it using only your runbooks, dashboards and node-level tools (`journalctl`, `crictl`, `talosctl`), then extend the runbooks to cover what they missed.

#### OPS-11. Debug a failing multi-service application with traces 🏠
**Learn:** tracing-based root-cause analysis in a realistic service graph.  
**Build:** Deploy TeaStore or TrainTicket **only for this advanced project**, inject a known latency/error fault.  
**Prove:** Follow cross-service traces to culprit; publish a minimal incident runbook.

#### OPS-12. Automated, guarded incident remediation 🔀
**Learn:** runbooks, event triggers, safe automation, audit logs and rollback.  
**Build:** Small diagnostic script/workflow triggered by an alert; allow only a well-scoped repair after checks.  
**Prove:** Known issue is detected and safely mitigated; unknown issue stops for review.

**Run it from Slack (ChatOps):** send CloudWatch alarms and GuardDuty findings (F-28) to a Slack channel through Amazon Q Developer in chat applications (formerly AWS Chatbot), and let on-call engineers run a small set of approved actions from Slack (an SSM Automation runbook or a Lambda: restart a service, scale out, fetch recent logs) under an IAM role that allows only those actions; show an allowed action working from Slack, a disallowed one refused, and every action recorded in CloudTrail with who ran it.

**Make the self-healing safe:** use anomaly-detection alarms (a band learned from history) and composite alarms (page only when errors are high *and* the canary fails), trigger SSM Automation runbooks from EventBridge, and give every automatic fix a cooldown, a retry limit and a check that it worked; if the fix fails or repeats too often, escalate to a person instead of looping. Drill: a stopped Nginx is restarted once and verified; a crashed instance is replaced by the Auto Scaling group; sustained CPU adds capacity; a fix that keeps failing pages someone after its retry limit.

### Releases, data and recovery

#### OPS-13. Blue/green deployment with fast traffic switching 🔀
**Learn:** old/new environments, switch-over, rollback and state dependencies.  
**Build:** Two app versions (blue/green) behind a Service/Ingress or AWS ALB.  
**Prove:** Flip active target and roll back without rebuilding the old version. On AWS, also try the switch at the DNS layer with Route 53 **weighted records** (100/0 → 0/100) and compare it with switching ALB target groups: DNS switching is slowed by record TTLs and client caching, while the ALB switch is near-instant. **Separate from canary: two complete versions, not progressive percentage steps.**

#### OPS-14. Database connections with verified TLS 🏠
**Learn:** PostgreSQL `sslmode=disable/require/verify-ca/verify-full`, hostname validation.  
**Build:** PostgreSQL with server cert and a tiny client.  
**Prove:** Compare each mode and deliberately use the wrong hostname; inspect `pg_stat_ssl`. Also enforce TLS on the **server** so a careless client can't opt out: `hostssl … scram-sha-256` plus `hostnossl … reject` in `pg_hba.conf` (on RDS, `rds.force_ssl=1`), and show `sslmode=disable` is refused. Gotcha: Postgres refuses a key file readable by others, so mount it with `defaultMode: 0600` and the right ownership.

#### OPS-15. Protect sensitive data: KMS encryption, secrets and password storage 🔀
**Learn:**
- **Hashing vs encryption:** passwords are hashed (argon2 or bcrypt), never encrypted.
- **Envelope encryption:** a KMS key never leaves KMS, and `Encrypt` takes at most 4 KB, so real data is encrypted locally: `GenerateDataKey` returns a plaintext data key (use it, then throw it away) and an encrypted copy stored next to the data.
- **AWS-managed vs customer-managed keys:** only a customer-managed key can have its own policy, be shared across accounts, or be disabled.
- **The key policy is the root of access:** IAM policies only count if the key policy lets the account hand access to IAM. Grants give services temporary access.
- **Rotation:** automatic yearly rotation keeps the old key versions, so old data still decrypts; the alternative is manual rotation behind an alias.
- **Request quotas:** KMS returns `ThrottlingException` at high volume; data-key caching and S3 Bucket Keys (F-25) cut the number of calls.
- **Deleting a key:** scheduled deletion has a 7–30 day waiting period, and disabling a key first is the safer test.
- **Parameter Store vs Secrets Manager:** Parameter Store has `SecureString` encrypted with KMS, paths per environment and a free standard tier, but no built-in rotation; Secrets Manager rotates through a Lambda, can be shared across accounts with a resource policy, and costs per secret.
- **Encrypted CloudWatch log groups:** with a customer-managed key, the key policy has to allow the CloudWatch Logs service.
- **Terraform state:** a secret read through a Terraform data source ends up in plain text in the state.

**Build:**
- The small registration API hashes passwords and encrypts one sensitive field (say, a national ID number) with envelope encryption, using the AWS Encryption SDK and a customer-managed key.
- App config lives in Parameter Store under `/app/dev/…` and `/app/prod/…`, with the database password as a `SecureString`.
- An API token lives in Secrets Manager with rotation.
- A log group is encrypted with the same key.
- The app's role may read only its own environment's path and use only `kms:Decrypt` on that key.

**Prove:**
- The database holds only password hashes and ciphertext: a stolen dump without KMS access reveals nothing.
- A role with full IAM permissions but left out of the key policy can't decrypt; the key policy wins. Always keep yourself as a key administrator, or the key is locked for good.
- The dev role reads `/app/dev/*` but gets AccessDenied on `/app/prod/*`; without `kms:Decrypt` it gets only the encrypted value of a `SecureString`.
- Data encrypted before a key rotation still decrypts afterwards. Rotate the Secrets Manager secret, and the app keeps working because it re-reads the secret (VM-17 does the same for RDS).
- Call `Decrypt` in a loop until `ThrottlingException`, then turn on data-key caching and show the calls drop.
- Disable the key and watch the app and the encrypted log group fail at once: that's the blast radius of one key. Re-enable it, then schedule deletion and cancel it inside the waiting period.
- Find a secret in plain text in the Terraform state, then fix it: the app reads the secret at runtime, and the state is encrypted and access-restricted (F-14).
- Write down when you'd need CloudHSM (a single-tenant hardware security module, for compliance) or Nitro Enclaves (processing data even the instance's admin can't see). Note them only; don't build them.

(The one place for KMS and secrets: F-25 applies KMS to S3, K8S-46 reads Secrets Manager from EKS, VM-17 rotates the RDS password, and VM-14 keeps agent config in Parameter Store.)

#### OPS-16. PostgreSQL operator with backup, recovery and failover 🏠
**Learn:** CloudNativePG, replicas, automated failover, backup and point-in-time recovery.  
**Build:** Small CloudNativePG cluster with object-store backups.  
**Prove:** Kill primary and test promotion; restore to a recorded point; compare RDS versus operator-managed DB.

#### OPS-17. Database schema migration in CI/CD 🏠
**Learn:** forward/backward-compatible migrations, rollback and release coordination.  
**Build:** Small database and migration job included in deployment workflow.  
**Prove:** Old and new app versions remain compatible through an expand/contract change.

#### OPS-18. Kubernetes backup/restore using Velero 🔀
**Learn:** namespace backups, PV snapshots and application recovery.  
**Build:** One app with persistent data, Velero backup and object storage.  
**Prove:** Delete namespace in lab; restore resources and data and measure recovery time.

**More drills:** back up on one cluster and restore onto a different one with a timer running, and write the measured RTO down; hit a missing prerequisite on the way (a StorageClass name that doesn't exist on the target) and fix it with a StorageClass mapping; rebuild a whole cluster from scratch (K8S-14) and restore its workloads into it.

#### OPS-19. Backups an attacker can't delete: AWS Backup across accounts with restore tests ☁️
**Learn:** why backups in the same account aren't enough (whoever gets admin there can delete them too); AWS Backup plans (schedule, retention, lifecycle to cold storage) assigned to resources **by tag**; copying recovery points to another region and to a separate backup account in the organization (F-19; cross-account copy has to be enabled for the organization first); encrypting with a **customer-managed KMS key**, because backups encrypted with AWS-managed keys can't be shared across accounts; **Vault Lock** in governance mode (users with special permission can still change it) vs compliance mode (after its grace period, nobody can shorten retention or delete early, not even the root user), plus logically air-gapped vaults; **restore testing** that restores on a schedule and checks the result; Backup Audit Manager reports ("is every prod resource backed up and copied?").
**Build:** In Terraform: a backup plan for everything tagged `backup=daily` (the RDS database from VM-17, the EBS volumes from VM-16, an EFS file system, a DynamoDB table), copies to a second region and to a backup account whose vault is locked; a restore-testing plan that restores the latest RDS and EBS recovery points weekly and runs a validation check; EventBridge alerts on failed backup or copy jobs.
**Prove:**
- Tag a new volume `backup=daily` and see it backed up without touching the plan.
- As an admin in the workload account, try to delete the copies in the backup account, and in the locked vault try to delete a recovery point early: both are refused.
- Delete the production database and restore it in the backup account from the copy; record the RPO and RTO you actually got.
- The weekly restore test passes on its own, and a deliberately broken validation fails and alerts.
- The audit report flags a prod resource left without the tag.
- **Practise with care:** a compliance-mode lock can't be undone, and its recovery points can't be deleted (and keep billing) until their retention ends. Use governance mode, or compliance mode with a short retention removed during its grace period, and destroy everything else afterwards.

(The AWS-managed counterpart of VM-06's restic backups and OPS-18's Velero; OPS-20 builds the cross-region failover on top.)

#### OPS-20. AWS disaster recovery across regions ☁️
**Learn:** RPO/RTO, Route 53 failover, backup replication and regional recovery.  
**Build:** Two small regional environments with health-check-based failover and replicated recovery data.  
**Prove:** Simulate primary failure; record failover time and recovery point. Use Route 53 health checks with **failover** records (primary/secondary) and compare with **latency-based** records serving both regions active-active; show how record TTL and the health check's interval and failure threshold add up to the failover time you measured.

### Optional extras

#### OPS-21. Small webhook receiver and asynchronous notification worker 🏠
**Learn:** HTTP webhook validation, queued event delivery and retries.  
**Build:** Tiny webhook receiver and RabbitMQ worker processing simulated CI status events.  
**Prove:** Duplicate events are handled safely; retry works during worker interruption.

#### OPS-22. Optional portfolio/operations CLI 🏠
**Learn:** lightweight CLI state management and reporting.  
**Build:** A CLI to track lab status, commands and lessons learned.  
**Prove:** Create/update/list projects. **Deferred in the source; not essential DevOps platform practice.**

---

### Comparing the three tracks

#### OPS-23. Same app on EC2, EKS and ECS: a comparison write-up ☁️
**Learn:** the real trade-offs between the three deployment targets, measured rather than assumed.  
**Build:** One small app (health endpoint, one secret, logs to the platform's default) deployed three ways by reusing earlier labs: an EC2 fleet (VM-14), EKS with Helm and Argo CD (K8S-24, K8S-50), and ECS on Fargate with its pipeline (SL-01, SL-02).  
**Prove:** Fill one table per target: time to the first working deploy, lines of infrastructure code, time to ship a new version, how rollback works and how long it takes, how scaling behaves, what you have to patch (OS, nodes, nothing), idle hourly cost and cost at three replicas, and how logs, secrets and identity work. Finish with one page on when you'd choose each. Destroy all three afterwards. (A write-up that reuses existing labs, not a new build.)

## Important source-vs-extension notes

- Projects **F-20** (private-subnet production VPC) and **F-17** (keyless admin access) are expanded learning exercises beyond the exact source technical specification; they are included to keep the labs practical and independent.
- Where source project documents used outdated example versions or strict size numbers, this catalog preserves the *learning goal* rather than requiring a historical runtime/version to reproduce the exercise. Check current compatibility before implementation.
- The source's Sock Shop reference was designed as a unified platform; **this catalog intentionally removes that dependency**. Use **one test API** by default; use Instavote for service discovery, Sock Shop for richer workflows, and TeaStore/TrainTicket only for tracing/diagnosis.
- For live cloud labs, use a sandbox account, configure a budget, and remove EKS, ALB, NAT gateways, RDS, public IP resources and storage when finished.
