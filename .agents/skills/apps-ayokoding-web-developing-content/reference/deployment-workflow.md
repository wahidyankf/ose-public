# Deployment Workflow

## Deployment Workflow

ayokoding-web is a Go app that runs on a VM. It has no deploy branch. This repository has no workflow that releases it: the independent release pipeline of the `ose-private` infra plan `infra-ayokoding-web-vm-deploy` builds it from `main` and deploys it to the VM.

### Release Source

- **Source**: `main`, the sole integration target
- **No deploy branch**: no `prod-*` or `stag-*` branch exists for ayokoding-web; do not commit to or push to one

### Release

- Merging to `main` is where this repository's work ends
- A merged change reaches production only when that pipeline is enabled and runs; until then the change is merged, not deployed

### Checking the Deployed Commit

Read the release check that the release pipeline publishes and compare the commit it names with the latest commit on `main`.
