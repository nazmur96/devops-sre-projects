# DevOps / SRE Project Catalog

**131 mini projects · 3 available lab write-ups · 1 in progress · 127 coming soon**

Learn one idea, build the smallest useful system, deliberately break it, then prove recovery and clean up.

[Start here](https://github.com/nazmur96/devops-sre-projects/blob/main/README.md) · [Full Learn / Build / Prove guide](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/PROJECT-GUIDE.md) · [Numbering map](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/CATALOG-NUMBERING.md)

**Available** means an existing lab write-up with recorded build/proof evidence. **In progress** links to a partial implementation. **Coming soon** means the implementation and write-up are not yet published here; the learning objective is already in the full guide. These are historical lab records, not currently running infrastructure.

Local = local option; AWS = billable cloud exercise; Either = local or cloud. Review each lab’s cost and cleanup before deployment. A budget is an alert, not a spending cap.

## Foundations

**28 projects**

| ID | Project | Environment | Status |
| :--- | :--- | :--- | :--- |
| **F-01** | Prevent leaked secrets with Git hooks | Local | Coming soon |
| **F-02** | Production-quality multi-stage Docker images | Local | Coming soon |
| **F-03** | Speed up Docker builds using layer caching | Local | Coming soon |
| **F-04** | Secure image supply chain and registry publishing | Either | Coming soon |
| **F-05** | Compose networking for a small three-tier app | Local | Coming soon |
| **F-06** | Self-hosted OCI registry and Helm chart repository | Local | Coming soon |
| **F-07** | GitHub Actions code-quality pipeline | Local | Coming soon |
| **F-08** | Build, scan and publish Docker images with GitHub Actions | Either | Coming soon |
| **F-09** | Secure GitHub Actions AWS access using OIDC | AWS | Coming soon |
| **F-10** | Environment-aware CI/CD approvals and notifications | Local | Coming soon |
| **F-11** | Harden GitHub Actions workflows | Local | Coming soon |
| **F-12** | Shared pipeline library: reusable workflows and composite actions | Local | Coming soon |
| **F-13** | Fast, cheap CI: filters, caching, matrix and concurrency | Local | Coming soon |
| **F-14** | [Terraform remote state, modules and locks](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/02-terraform-state/README.md) | AWS | Available |
| **F-15** | Test Terraform infrastructure and detect drift | AWS | Coming soon |
| **F-16** | Terraform in CI/CD: plan on PR, apply after approval | AWS | Coming soon |
| **F-17** | Administer AWS/EKS without long-lived access keys | AWS | Coming soon |
| **F-18** | IAM roles end to end: every way a person or service gets AWS access without keys | AWS | Coming soon |
| **F-19** | Multi-account foundation: Organizations, SCPs and cross-account roles | AWS | Coming soon |
| **F-20** | [Build a 3-tier AWS VPC with public/private subnets](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/03-three-tier-vpc/README.md) | AWS | In progress |
| **F-21** | [Build restrictive AWS security groups and test traffic](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/04-security-groups/README.md) | AWS | Available |
| **F-22** | Private access to AWS services: VPC endpoints and PrivateLink | AWS | Coming soon |
| **F-23** | Connect VPCs: peering vs Transit Gateway | AWS | Coming soon |
| **F-24** | Site-to-site VPN from the homelab to AWS, with hybrid DNS | Either | Coming soon |
| **F-25** | S3 access control and encryption | AWS | Coming soon |
| **F-26** | S3 versioning, lifecycle and replication | AWS | Coming soon |
| **F-27** | Automated AWS cost controls | AWS | Coming soon |
| **F-28** | Detect and respond to threats and misconfigurations on AWS | AWS | Coming soon |

## Linux servers & EC2

**19 projects**

| ID | Project | Environment | Status |
| :--- | :--- | :--- | :--- |
| **VM-01** | Idempotent Linux workstation provisioning | Local | Coming soon |
| **VM-02** | Linux log rotation and incident extraction | Local | Coming soon |
| **VM-03** | Run an app properly on a Linux server: systemd and Nginx with TLS | Local | Coming soon |
| **VM-04** | Harden SSH and host firewall | Local | Coming soon |
| **VM-05** | Prove a server is compliant: CIS scan, auditd and automated remediation | Local | Coming soon |
| **VM-06** | Storage, backups and tested restores | Either | Coming soon |
| **VM-07** | Migrate repeatable server setup from Bash to Ansible | Local | Coming soon |
| **VM-08** | Linux performance and failure troubleshooting lab | Local | Coming soon |
| **VM-09** | Linux networking from scratch: namespaces, bridges, NAT and WireGuard | Local | Coming soon |
| **VM-10** | Build a container by hand from Linux primitives | Local | Coming soon |
| **VM-11** | Highly available web tier without Kubernetes: HAProxy and keepalived | Local | Coming soon |
| **VM-12** | CI/CD to Linux servers: rolling deploys with automatic rollback | Local | Coming soon |
| **VM-13** | Golden image factory with Packer | Either | Coming soon |
| **VM-14** | EC2 fleet behind an ALB: launch templates, Auto Scaling and spot | AWS | Coming soon |
| **VM-15** | Patch and operate an EC2 fleet without SSH: Systems Manager at scale | AWS | Coming soon |
| **VM-16** | EBS volumes: mount, resize, snapshot and restore | AWS | Coming soon |
| **VM-17** | Secure managed PostgreSQL on Amazon RDS | AWS | Coming soon |
| **VM-18** | Central traffic inspection: Gateway Load Balancer vs AWS Network Firewall | AWS | Coming soon |
| **VM-19** | Monolith-to-container migration playbook | Local | Coming soon |

## Kubernetes & EKS

**56 projects**

| ID | Project | Environment | Status |
| :--- | :--- | :--- | :--- |
| **K8S-01** | Build a multi-node local Kubernetes playground | Local | Coming soon |
| **K8S-02** | Deploy a small microservices app with Kubernetes primitives | Local | Coming soon |
| **K8S-03** | Pod probes and graceful zero-downtime shutdown | Local | Coming soon |
| **K8S-04** | HPA from CPU and memory metrics | Local | Coming soon |
| **K8S-05** | Event-driven Kubernetes autoscaling with KEDA | Either | Coming soon |
| **K8S-06** | Run a stateful workload using StatefulSet and PVC | Local | Coming soon |
| **K8S-07** | Network-backed volumes on local Kubernetes | Local | Coming soon |
| **K8S-08** | Namespace multi-tenancy with RBAC, quotas and NetworkPolicy | Local | Coming soon |
| **K8S-09** | Virtual Kubernetes clusters for tenant isolation | Local | Coming soon |
| **K8S-10** | Bare-metal LoadBalancer Services with MetalLB | Local | Coming soon |
| **K8S-11** | Cilium eBPF networking and Hubble observability | Local | Coming soon |
| **K8S-12** | Layer-7-aware Kubernetes traffic policy | Local | Coming soon |
| **K8S-13** | Compare alternative Kubernetes distributions | Local | Coming soon |
| **K8S-14** | Run your own control plane: a Talos cluster from Terraform, and etcd operations | Local | Coming soon |
| **K8S-15** | Upgrade Kubernetes without downtime, on your own clusters and on EKS | Either | Coming soon |
| **K8S-16** | [Run EKS from Terraform with managed node groups](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/01-eks-managed-node-groups/01-development-environment.md) | AWS | Available |
| **K8S-17** | Use Kubernetes ServiceAccount IAM with IRSA | AWS | Coming soon |
| **K8S-18** | Give a pod S3 access with EKS Pod Identity | AWS | Coming soon |
| **K8S-19** | Dynamically provision EBS volumes for EKS pods | AWS | Coming soon |
| **K8S-20** | Keep EKS stateless: move the app's data to AWS managed services | AWS | Coming soon |
| **K8S-21** | Node scaling and cost controls with Cluster Autoscaler or Karpenter | AWS | Coming soon |
| **K8S-22** | EKS Auto Mode: let AWS run the nodes and core add-ons | AWS | Coming soon |
| **K8S-23** | See and cut Kubernetes cost: OpenCost, right-sizing and scale-down | Either | Coming soon |
| **K8S-24** | Create reusable Helm charts for multiple environments | Local | Coming soon |
| **K8S-25** | Helm lifecycle hooks and chart tests | Local | Coming soon |
| **K8S-26** | Recover from a failed Helm upgrade | Local | Coming soon |
| **K8S-27** | CI tests for a Helm chart | Local | Coming soon |
| **K8S-28** | Consume and upgrade a third-party Helm chart safely | Either | Coming soon |
| **K8S-29** | Shared library chart and umbrella chart for several services | Local | Coming soon |
| **K8S-30** | Kustomize base and overlays for multiple environments | Local | Coming soon |
| **K8S-31** | One Ingress routes several apps by hostname and path | Local | Coming soon |
| **K8S-32** | Gateway API: the successor to Ingress | Local | Coming soon |
| **K8S-33** | AWS API Gateway vs Kubernetes Gateway API: the same app three ways | AWS | Coming soon |
| **K8S-34** | Shared ALB for multiple namespaces and teams | AWS | Coming soon |
| **K8S-35** | Public HTTPS with Route 53, ACM and ALB | AWS | Coming soon |
| **K8S-36** | Debug AWS Load Balancer Controller failures | AWS | Coming soon |
| **K8S-37** | Compare ALB termination with ALB-to-pod HTTPS re-encryption | AWS | Coming soon |
| **K8S-38** | NLB TLS listener versus TCP passthrough | AWS | Coming soon |
| **K8S-39** | Manage in-cluster TLS using cert-manager | Local | Coming soon |
| **K8S-40** | Automate Let's Encrypt certificates with DNS-01 and Route 53 | AWS | Coming soon |
| **K8S-41** | Certificate expiry and renewal incident drill | Either | Coming soon |
| **K8S-42** | Manual mutual TLS for two services | Local | Coming soon |
| **K8S-43** | Service mesh traffic security and observability | Local | Coming soon |
| **K8S-44** | Secure edge and ingress rate limiting | Either | Coming soon |
| **K8S-45** | OpenBao secrets engine with Kubernetes authentication | Local | Coming soon |
| **K8S-46** | ESO + AWS Secrets Manager + EKS Pod Identity | AWS | Coming soon |
| **K8S-47** | Encrypted secrets in Git: Sealed Secrets vs SOPS + age | Local | Coming soon |
| **K8S-48** | Admission policy as code using Kyverno | Local | Coming soon |
| **K8S-49** | Runtime threat detection with Falco | Local | Coming soon |
| **K8S-50** | Argo CD GitOps self-healing and multi-environment promotion | Local | Coming soon |
| **K8S-51** | Argo CD AppProject guardrails and project RBAC | Local | Coming soon |
| **K8S-52** | App-of-apps: one parent Application for a whole product | Local | Coming soon |
| **K8S-53** | ApplicationSets: one definition for many clusters and environments | Either | Coming soon |
| **K8S-54** | Continuous promotion with Kargo on top of Argo CD | Local | Coming soon |
| **K8S-55** | Argo CD Image Updater: `argocd` vs `git` write-back | Local | Coming soon |
| **K8S-56** | Progressive canary delivery and rollback | Local | Coming soon |

## Managed containers & serverless

**5 projects**

| ID | Project | Environment | Status |
| :--- | :--- | :--- | :--- |
| **SL-01** | ECS on Fargate behind an ALB | AWS | Coming soon |
| **SL-02** | Deploy to ECS from GitHub Actions: rolling, circuit breaker and blue/green | AWS | Coming soon |
| **SL-03** | ECS microservices: Service Connect, service discovery and tracing | AWS | Coming soon |
| **SL-04** | Serverless API: Lambda behind API Gateway | AWS | Coming soon |
| **SL-05** | CloudFront for static content | AWS | Coming soon |

## Operations

**23 projects**

| ID | Project | Environment | Status |
| :--- | :--- | :--- | :--- |
| **OPS-01** | Prometheus monitoring and Alertmanager | Local | Coming soon |
| **OPS-02** | Centralized logs for Kubernetes and Linux servers | Local | Coming soon |
| **OPS-03** | End-to-end observability with OpenTelemetry: why is it slow when every pod is healthy? | Local | Coming soon |
| **OPS-04** | Migrate to the Grafana LGTM stack without touching the apps: Loki, Grafana, Tempo, Mimir and Alloy | Either | Coming soon |
| **OPS-05** | A central observability platform for several EKS clusters | AWS | Coming soon |
| **OPS-06** | AWS-native observability for an EC2 app: CloudWatch logs, metrics and alarms | AWS | Coming soon |
| **OPS-07** | AWS-native observability for EKS: Container Insights, control-plane logs, X-Ray and Application Signals | AWS | Coming soon |
| **OPS-08** | SLO dashboards and burn-rate alerting | Local | Coming soon |
| **OPS-09** | Load test and identify the bottleneck | Local | Coming soon |
| **OPS-10** | Chaos experiment and incident postmortem | Local | Coming soon |
| **OPS-11** | Debug a failing multi-service application with traces | Local | Coming soon |
| **OPS-12** | Automated, guarded incident remediation | Either | Coming soon |
| **OPS-13** | Blue/green deployment with fast traffic switching | Either | Coming soon |
| **OPS-14** | Database connections with verified TLS | Local | Coming soon |
| **OPS-15** | Protect sensitive data: KMS encryption, secrets and password storage | Either | Coming soon |
| **OPS-16** | PostgreSQL operator with backup, recovery and failover | Local | Coming soon |
| **OPS-17** | Database schema migration in CI/CD | Local | Coming soon |
| **OPS-18** | Kubernetes backup/restore using Velero | Either | Coming soon |
| **OPS-19** | Backups an attacker can't delete: AWS Backup across accounts with restore tests | AWS | Coming soon |
| **OPS-20** | AWS disaster recovery across regions | AWS | Coming soon |
| **OPS-21** | Small webhook receiver and asynchronous notification worker | Local | Coming soon |
| **OPS-22** | Optional portfolio/operations CLI | Local | Coming soon |
| **OPS-23** | Same app on EC2, EKS and ECS: a comparison write-up | AWS | Coming soon |

## Existing lab evidence

- **[F-14 — Terraform remote state, modules and locks](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/02-terraform-state/README.md):** Build, proofs and cleanup recorded complete on November 6, 2026.
- **[F-20 — Build a 3-tier AWS VPC with public/private subnets](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/03-three-tier-vpc/README.md):** Implementation checkpoint dated November 7, 2026; not deployed and live proofs pending.
- **[F-21 — Build restrictive AWS security groups and test traffic](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/04-security-groups/README.md):** Build, allowed/denied traffic proofs and cleanup recorded complete on November 8, 2026.
- **[K8S-16 — Run EKS from Terraform with managed node groups](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/01-eks-managed-node-groups/01-development-environment.md):** Build and required proofs recorded complete. November 6 cleanup checks found empty state and no named cluster, VPC or NAT Elastic IP; a separate orphaned-volume scan was not captured.

## Maintaining this index

The project titles and IDs come from `docs/PROJECT-GUIDE.md`; published lab links and evidence come from `catalog/progress.json`. Run `node scripts/generate-catalog.mjs` inside the development environment after updating either. Keep IDs stable when adding projects.

Existing implementation folders retain their original names so links, Terraform roots and cleanup scopes remain intact. The numbering map explains their current catalog IDs.
