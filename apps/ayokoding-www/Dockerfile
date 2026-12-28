# Build context: the workspace root (podman build -f apps/ayokoding-www/Dockerfile .). The stages build the bundled
# browser scripts and the embedded datasets, then the Go binary, then a runtime with the course corpus and no secret.
FROM docker.io/library/node:24.24.0-alpine3.24@sha256:0a86784c21bbebb1d901d01fcfb06659da580c0d7e81a712d93e4fa2fb3a89f0 AS assets
WORKDIR /src
ENV PATH="/opt/pnpm:${PATH}"
RUN apk add --no-cache bash=5.3.9-r1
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
RUN pnpm install --frozen-lockfile --ignore-scripts --filter open-sharia-enterprise
COPY libs/ayokoding-data/data libs/ayokoding-data/data
COPY apps/ayokoding-www/assets apps/ayokoding-www/assets
COPY apps/ayokoding-www/scripts apps/ayokoding-www/scripts
COPY apps/ayokoding-www/internal apps/ayokoding-www/internal
WORKDIR /src/apps/ayokoding-www
RUN ./scripts/build-assets.sh

FROM docker.io/library/golang:1.27.5-alpine3.24@sha256:73ccbb50bd7aee45389a12248d61e76f144a841429551fd6208201b535b09868 AS build
WORKDIR /src/apps/ayokoding-www
COPY apps/ayokoding-www/go.mod apps/ayokoding-www/go.sum ./
RUN go mod download
COPY apps/ayokoding-www/cmd cmd
COPY apps/ayokoding-www/internal internal
COPY --from=assets /src/apps/ayokoding-www/internal/adapters/in/web/assets/dist internal/adapters/in/web/assets/dist
COPY --from=assets /src/apps/ayokoding-www/internal/adapters/out/shareddata/data internal/adapters/out/shareddata/data
RUN CGO_ENABLED=0 go build -trimpath -o /out/ayokoding-www ./cmd/ayokoding-www

FROM docker.io/library/alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf AS runtime
LABEL org.opencontainers.image.source="https://github.com/wahidyankf/ose-public"
LABEL org.opencontainers.image.description="AyoKoding learning site (Go net/http and htmx server)"
RUN apk add --no-cache busybox=1.37.0-r35 busybox-binsh=1.37.0-r35 ssl_client=1.37.0-r35 ca-certificates=20261020-r0 libcrypto3=3.5.10-r0 libssl3=3.5.10-r0 \
    && addgroup -S app && adduser -S app -G app
WORKDIR /app
COPY --from=build --chown=app:app /out/ayokoding-www /app/ayokoding-www
COPY --chown=app:app apps/ayokoding-www/content /app/content
COPY --chown=app:app apps/ayokoding-www/manifests /app/manifests
ENV AYOKODING_WEB_HOST=0.0.0.0 AYOKODING_WEB_PORT=3102 AYOKODING_WEB_CONTENT_DIR=/app/content AYOKODING_WEB_MANIFESTS_DIR=/app/manifests
EXPOSE 3102
USER app
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD ["wget", "--quiet", "--tries=1", "--spider", "http://127.0.0.1:3102/readyz"]
CMD ["/app/ayokoding-www"]
