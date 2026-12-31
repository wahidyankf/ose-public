# ose-probe

A minimal probe image for an external check. The workflow `.github/workflows/container-images.yml` builds, scans, signs
and verifies it, as it does the other images it publishes.

It is one stage on the official Node 24 Alpine image pinned by digest, the same base as the OrganicLever runtime, with
npm, npx, corepack and yarn removed and checked at build time. The apk packages are the versions the repository runtime
stages review (AyoKoding and ose-www). It runs as UID 65534 and copies nothing in: the probe programs come from a
ConfigMap mounted at run time. Its default command is `sleep 600`; the caller supplies the command it runs.
