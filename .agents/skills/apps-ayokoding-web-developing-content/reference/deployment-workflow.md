# Deployment Workflow

## Deployment Workflow

ayokoding-web is a Go app that runs on a VM. It has no deploy branch: the release pipeline builds it from `main` and deploys it to the VM.

### Release Source

- **Source**: `main`, the sole integration target
- **No deploy branch**: no `prod-*` or `stag-*` branch exists for ayokoding-web; do not commit to or push to one

### Scheduled Release

- A merged change reaches production at the next scheduled release
- The release pipeline deploys the commit of `main` it builds

### Checking the Deployed Commit

`/_release` shows the commit that is deployed. Compare it with the latest commit on `main` to see whether a merge has reached production.
