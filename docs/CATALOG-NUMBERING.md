# Catalog IDs and older lab numbers

The current catalog uses stable, track-prefixed IDs. Older documents were written against an earlier catalog and used separate local lab numbers. Those are historical references, not the current project IDs.

| Current ID | Project | Earlier catalog number | Local lab / folder |
| :--- | :--- | :--- | :--- |
| **F-14** | Terraform remote state, modules and locks | #16 | `02-terraform-state` |
| **F-20** | Three-tier AWS VPC | #17 | `03-three-tier-vpc` |
| **F-21** | Restrictive AWS security groups | #18 | `04-security-groups` |
| **K8S-16** | EKS with managed node groups | #23 | `01-eks-managed-node-groups` |

Use the current ID when selecting a project. Folder numbers describe the order these four labs were originally worked on; they are not catalog positions.

The paths are deliberately preserved. The EKS Terraform root remains `terraform/`; the other roots remain under their original `labs/` folders. Renaming folders would add risk to state/backend paths and break existing documentation links without improving the learning sequence.

Historical command transcripts and learner-reported results keep their original wording and dates. Each guide now includes a current-ID notice at the top. The [catalog](https://github.com/nazmur96/devops-sre-projects/blob/main/CATALOG.md) is the current navigation index; the [full guide](https://github.com/nazmur96/devops-sre-projects/blob/main/docs/PROJECT-GUIDE.md) defines project scope.
