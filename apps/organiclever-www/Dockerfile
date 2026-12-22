# Build context: workspace root (../../.. from infra/dev/organiclever-www/).
FROM docker.io/library/node:24.24.0-alpine3.24@sha256:0a86784c21bbebb1d901d01fcfb06659da580c0d7e81a712d93e4fa2fb3a89f0 AS base
# Apply the exact security packages shared by the AMD64 and ARM64 builds.
RUN apk add --no-cache --upgrade \
    busybox=1.37.0-r35 busybox-binsh=1.37.0-r35 ssl_client=1.37.0-r35 \
    libcrypto3=3.5.10-r0 libssl3=3.5.10-r0 zlib=1.4-r0 \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx \
    && rm -rf /usr/local/lib/node_modules/npm \
    && test "$(node --version)" = v24.24.0 \
    && ! command -v npm \
    && ! command -v npx

FROM base AS build
WORKDIR /app
ENV PATH="/opt/pnpm:${PATH}"
RUN set -eu; \
    pnpm_version=12.29.0; \
    architecture=$(node -p 'process.arch'); \
    case "$architecture" in \
      x64) checksum=c996895e2487dc6946336576d188f24ac2ed315759f109bea0ef529deeac3b06 ;; \
      arm64) checksum=0743d9881b6fb531ed44c0c92fde9a064e77c0227d9762794e5efe4a5b7bad01 ;; \
      *) printf 'Unsupported Node architecture: %s\n' "$architecture" >&2; exit 1 ;; \
    esac; \
    archive_url="https://github.com/pnpm/pnpm/releases/download/v${pnpm_version}/pnpm-linux-${architecture}-musl.tar.gz"; \
    archive=/tmp/pnpm.tar.gz; \
    checksum_file="${archive}.sha256"; \
    wget -q -O "$archive" "$archive_url"; \
    printf '%s  %s\n' "$checksum" "$archive" > "$checksum_file"; \
    sha256sum -c "$checksum_file"; \
    mkdir -p /opt/pnpm; \
    tar -xzf "$archive" -C /opt/pnpm; \
    rm "$archive" "$checksum_file"; \
    test "$(pnpm --version)" = "$pnpm_version"

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/organiclever-www/package.json apps/organiclever-www/package.json
COPY libs/web-ui/package.json libs/web-ui/package.json
COPY libs/web-ui-token/package.json libs/web-ui-token/package.json
COPY libs/ts-env-loader/package.json libs/ts-env-loader/package.json
RUN pnpm --filter organiclever-www... install --frozen-lockfile --ignore-scripts

COPY libs/web-ui/src/ libs/web-ui/src/
COPY libs/web-ui-token/src/ libs/web-ui-token/src/
COPY libs/ts-env-loader/src/ libs/ts-env-loader/src/
COPY apps/organiclever-www/src/ apps/organiclever-www/src/
COPY apps/organiclever-www/next-env.d.ts apps/organiclever-www/next.config.ts \
    apps/organiclever-www/postcss.config.mjs apps/organiclever-www/tsconfig.json apps/organiclever-www/

ENV NEXT_TELEMETRY_DISABLED=1 ORGANICLEVER_WWW_STANDALONE_ROOT=/app
RUN pnpm --filter organiclever-www run build

FROM base AS runtime
LABEL org.opencontainers.image.source="https://github.com/wahidyankf/ose-public"
LABEL org.opencontainers.image.description="OrganicLever marketing website built with Next.js"

RUN addgroup -S app && adduser -S app -G app
WORKDIR /app
COPY --from=build --chown=app:app /app/apps/organiclever-www/.next/standalone/ ./
COPY --from=build --chown=app:app /app/apps/organiclever-www/.next/static/ apps/organiclever-www/.next/static/
COPY --chown=app:app scripts/next-with-port.mjs scripts/next-with-port.mjs
COPY --chown=app:app libs/ts-env-loader/src/port-resolver.ts libs/ts-env-loader/src/port-resolver.ts
USER app
EXPOSE 3200
ENV ORGANICLEVER_WWW_PORT=3200 HOSTNAME="0.0.0.0" NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["sh", "-c", "wget --no-verbose --tries=1 --spider http://127.0.0.1:${ORGANICLEVER_WWW_PORT}/ || exit 1"]

CMD ["node", "scripts/next-with-port.mjs", "--env", "ORGANICLEVER_WWW_PORT", "--default", "3200", "--server", "apps/organiclever-www/server.js"]
