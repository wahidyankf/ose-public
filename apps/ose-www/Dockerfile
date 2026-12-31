# Build context: the workspace root (podman build -f apps/ose-www/Dockerfile .). The image holds the OSE Platform
# Phoenix release only: no source tree, no test code, no secret. The secret key and the site settings arrive at run time.
FROM docker.io/hexpm/elixir:1.20.5-erlang-29.2-alpine-3.24.4@sha256:39be45edbca6b0428c1a5c17eac16141907cd9530ee9b891ab1bdf93709a3fd4 AS build
ENV MIX_ENV=prod LANG=C.UTF-8
WORKDIR /src
# Hex and Rebar come from the same checksum-pinned sources as the CI installer (scripts/install-beam-tools.sh). Each
# download is checked before it is used, so the build never fetches an unpinned tool. The build stage is discarded, so the
# PEM test fixtures inside the Hex source never reach the published image.
ENV MIX_REBAR3=/opt/beam/rebar3
WORKDIR /tmp/beam
RUN set -eu; \
    mkdir -p /opt/beam; \
    wget -q -O hex.tar.gz https://codeload.github.com/hexpm/hex/tar.gz/a0e90d9519aebef0bc49b679a8caa9869e76b1e3; \
    printf '%s  %s\n' f8325b410131753aba91b28b341cac0b375a3f8f48db6560f58804135f8fa963 hex.tar.gz > hex.tar.gz.sha256; \
    sha256sum -c hex.tar.gz.sha256; \
    wget -q -O rebar.tar.gz https://codeload.github.com/erlang/rebar3/tar.gz/bb0f19329970e3d37cdd3b7e799a45a7c36973be; \
    printf '%s  %s\n' f4e7c0e7f2400d140da69bf72720cb931b1943765faced8aa9809db6e0cdf92b rebar.tar.gz > rebar.tar.gz.sha256; \
    sha256sum -c rebar.tar.gz.sha256; \
    wget -q -O ssl_verify_fun.tar https://repo.hex.pm/tarballs/ssl_verify_fun-1.1.8.tar; \
    printf '%s  %s\n' 004014f4927a8e463fece26b2b942df6578385b3e2f77c28b8dcf0bd7e9f36c7 ssl_verify_fun.tar > ssl_verify_fun.tar.sha256; \
    sha256sum -c ssl_verify_fun.tar.sha256; \
    tar -xzf hex.tar.gz; \
    tar -xzf rebar.tar.gz; \
    mkdir ssl_verify_fun; \
    tar -xf ssl_verify_fun.tar -C ssl_verify_fun; \
    rm -rf rebar3-bb0f19329970e3d37cdd3b7e799a45a7c36973be/vendor/ssl_verify_fun; \
    mkdir rebar3-bb0f19329970e3d37cdd3b7e799a45a7c36973be/vendor/ssl_verify_fun; \
    tar -xzf ssl_verify_fun/contents.tar.gz -C rebar3-bb0f19329970e3d37cdd3b7e799a45a7c36973be/vendor/ssl_verify_fun; \
    cp ssl_verify_fun/metadata.config rebar3-bb0f19329970e3d37cdd3b7e799a45a7c36973be/vendor/ssl_verify_fun/hex_metadata.config
WORKDIR /tmp/beam/hex-a0e90d9519aebef0bc49b679a8caa9869e76b1e3
RUN MIX_ENV=prod mix archive.build -o /tmp/beam/hex-2.8.0.ez && mix archive.install /tmp/beam/hex-2.8.0.ez --force
WORKDIR /tmp/beam/rebar3-bb0f19329970e3d37cdd3b7e799a45a7c36973be
RUN ./bootstrap --offline && install -m 0755 _build/prod/bin/rebar3 /opt/beam/rebar3 && /opt/beam/rebar3 version && rm -rf /tmp/beam
WORKDIR /src
COPY apps/ose-www/mix.exs apps/ose-www/mix.lock apps/ose-www/
WORKDIR /src/apps/ose-www
RUN mix deps.get --only prod
COPY apps/ose-www/config config
COPY apps/ose-www/lib lib
COPY apps/ose-www/priv priv
# The site content is compiled into the release (lib/ose_web/content/adapters/compiled_snapshot.ex). CONTENT_SOURCE names
# the directory that becomes priv/content: the site's content by default, and the e2e fixture corpus for the image that
# the full suites run against. Nothing else differs between the two images. A missing source fails the copy.
ARG CONTENT_SOURCE=apps/ose-www/priv/content
RUN rm -rf priv/content
COPY ${CONTENT_SOURCE} priv/content
# The commit the image is built from. GET /readyz sends it as x-ose-web-revision, so a deployment proof can read the
# commit a running image was built from. The container-images workflow passes it; a build without one sends no header.
ARG OSE_WEB_REVISION=
ENV OSE_WEB_REVISION=${OSE_WEB_REVISION}
RUN mix compile && mix release --overwrite

FROM docker.io/library/alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf AS runtime
LABEL org.opencontainers.image.source="https://github.com/wahidyankf/ose-public"
LABEL org.opencontainers.image.description="OSE Platform public site (Phoenix LiveView release)"
RUN apk add --no-cache busybox=1.37.0-r35 busybox-binsh=1.37.0-r35 ssl_client=1.37.0-r35 ca-certificates=20261020-r0 libcrypto3=3.5.10-r0 libssl3=3.5.10-r0 ncurses-libs=6.6_p20260516-r0 zlib=1.4-r0 libstdc++=15.2.0-r5 \
    && addgroup -S app && adduser -S app -G app
WORKDIR /app
COPY --from=build --chown=app:app /src/apps/ose-www/_build/prod/rel/ose_web/ ./
ENV OSE_WEB_PORT=3210 LANG=C.UTF-8
EXPOSE 3210
USER app
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD ["wget", "--quiet", "--tries=1", "--spider", "http://127.0.0.1:3210/readyz"]
CMD ["bin/ose_web", "start"]
