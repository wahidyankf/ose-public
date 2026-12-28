# ose-probe

A minimal probe image for an external check. The workflow `.github/workflows/container-images.yml` builds, scans, signs
and verifies it, as it does the other images it publishes.

It is one Alpine stage pinned by digest, with the apk versions the AyoKoding runtime stage reviews. It runs as UID 65534
and copies nothing in. Its default command is `sleep 600`; the caller supplies the command it runs.
