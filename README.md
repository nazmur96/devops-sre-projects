<div align="center">

# DevOps / SRE — Learn, Build, Prove

**131 focused mini projects, from Linux foundations to cloud platforms and operations.**

A growing learning library. Build something small, break it deliberately, understand the failure, and document the proof.

[**Browse all 131 projects →**](https://github.com/nazmur96/devops-sre-projects/blob/main/CATALOG.md) · [Full learning guide](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/PROJECT-GUIDE.md)

</div>

## Choose a track

| Track | Projects | What you'll practise |
| :--- | ---: | :--- |
| [Foundations — F](https://github.com/nazmur96/devops-sre-projects/blob/main/CATALOG.md#foundations) | 28 | Git, containers, GitHub Actions, Terraform and AWS foundations |
| [Linux servers & EC2 — VM](https://github.com/nazmur96/devops-sre-projects/blob/main/CATALOG.md#linux-servers--ec2) | 19 | Linux, networking, configuration, fleets and EC2 |
| [Kubernetes & EKS — K8S](https://github.com/nazmur96/devops-sre-projects/blob/main/CATALOG.md#kubernetes--eks) | 56 | Workloads, clusters, networking, security and GitOps |
| [Managed containers & serverless — SL](https://github.com/nazmur96/devops-sre-projects/blob/main/CATALOG.md#managed-containers--serverless) | 5 | ECS, Fargate, Lambda and CloudFront |
| [Operations — OPS](https://github.com/nazmur96/devops-sre-projects/blob/main/CATALOG.md#operations) | 23 | Observability, reliability, data protection and recovery |

## Start with the published labs

These projects were built before the current catalog was organised. They now use the catalog's stable IDs; their existing folder paths still work.

| ID | Project | Publication status |
| :--- | :--- | :--- |
| **F-14** | [Terraform remote state, modules and locks](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/02-terraform-state/README.md) | Available — build, proofs and cleanup recorded |
| **F-20** | [Three-tier AWS VPC](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/03-three-tier-vpc/README.md) | In progress — implementation checkpoint; not deployed |
| **F-21** | [Restrictive AWS security groups](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/04-security-groups/README.md) | Available — build, proofs and cleanup recorded |
| **K8S-16** | [EKS with managed node groups](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/01-eks-managed-node-groups/01-development-environment.md) | Available — build and proofs recorded; cleanup caveat in catalog |

**127 further implementations are coming soon.** Their Learn / Build / Prove objectives are already available in the full guide. Published documentation does not imply every exercise is complete. See the [catalog evidence notes](https://github.com/nazmur96/devops-sre-projects/blob/main/CATALOG.md#existing-lab-evidence) for dates and limitations.

## How to use the library

1. Pick one learning objective from the catalog.
2. Read the prerequisites and decide whether to use a local or AWS environment.
3. Build the smallest setup that demonstrates the idea.
4. Run its proof, trigger a failure, recover, and record what happened.
5. Clean up and verify removal. Track cleanup separately from build success.

The exercises are independent; this is not one giant application deployment. Cloud labs can incur charges. Review costs first, use short-lived credentials, and keep state and secrets out of Git.

## Repository notes

This repository is now named `devops-sre-projects` to reflect all five tracks. GitHub redirects links from its earlier name. Older lab numbers and catalog numbers are explained in the [numbering map](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/CATALOG-NUMBERING.md). The [previous lab index](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/LEGACY-LAB-INDEX.md) preserves detailed checkpoints and layout notes.

Project tools belong in the Docker/DevPod development environment using the existing devcontainer and mise configuration. No implementation directories or Terraform roots were moved for this reorganisation.
