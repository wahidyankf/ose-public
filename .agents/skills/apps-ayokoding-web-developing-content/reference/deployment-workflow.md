# Deployment Workflow

## Deployment Workflow

ayokoding-web is a Go app that runs on a VM. It has no deploy branch. This repository has no workflow that releases it: the private repository's deploy pipeline builds it from `main` and deploys it to the VM, and starts only when this repository's scheduled `ayokoding-web-test-deploy-prod` workflow requests it, twice daily at 04:00 and 16:00 WIB (see [Scheduled Test-and-Request Workflows](../../../../repo-governance/development/infra/ci-conventions/github-actions-reusable-workflows-and-cron-scheduling.md#scheduled-test-and-request-workflows)).

### Release Source

- **Source**: `main`, the sole integration target
- **No deploy branch**: no `prod-*` or `stag-*` branch exists for ayokoding-web; do not commit to or push to one

### Release

- Merging to `main` is where this repository's work ends
- A merged change reaches production at the next request, up to about 12 hours after the merge, and only when that pipeline is enabled; until then the change is merged, not deployed

### Checking the Deployed Commit

Read the release check that the release pipeline publishes and compare the commit it names with the latest commit on `main`.
