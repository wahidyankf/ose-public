# A minimal probe image for an external check. It runs the Node 24 probe programs its caller mounts, and the sleep, sh,
# busybox wget and busybox nslookup that its own check runs, as UID 65534 under a restricted security context. It is the
# official Node 24 Alpine image pinned by digest, the same base as the OrganicLever runtime, with npm, npx, corepack and
# yarn removed. It copies nothing in.
FROM docker.io/library/node:24.24.0-alpine3.24@sha256:0a86784c21bbebb1d901d01fcfb06659da580c0d7e81a712d93e4fa2fb3a89f0
RUN apk add --no-cache busybox=1.37.0-r35 busybox-binsh=1.37.0-r35 ssl_client=1.37.0-r35 ca-certificates=20261020-r0 libcrypto3=3.5.10-r0 libssl3=3.5.10-r0 zlib=1.4-r0 \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /usr/local/lib/node_modules/yarn /opt/yarn-* \
    && test "$(node --version)" = v24.24.0 \
    && ! command -v npm && ! command -v npx && ! command -v corepack && ! command -v yarn && ! command -v yarnpkg
USER 65534:65534
CMD ["sleep", "600"]
