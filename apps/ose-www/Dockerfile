# Build context: the workspace root (podman build -f apps/ose-www/Dockerfile .). The image holds the OSE Platform
# Phoenix release only: no source tree, no test code, no secret. The secret key and the site settings arrive at run time.
FROM docker.io/hexpm/elixir:1.20.5-erlang-29.2-alpine-3.24.4@sha256:39be45edbca6b0428c1a5c17eac16141907cd9530ee9b891ab1bdf93709a3fd4 AS build
ENV MIX_ENV=prod LANG=C.UTF-8
WORKDIR /src
RUN mix local.hex --force && mix local.rebar --force
COPY apps/ose-www/mix.exs apps/ose-www/mix.lock apps/ose-www/
WORKDIR /src/apps/ose-www
RUN mix deps.get --only prod
COPY apps/ose-www/config config
COPY apps/ose-www/lib lib
COPY apps/ose-www/priv priv
RUN mix compile && mix release --overwrite

FROM docker.io/library/alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf AS runtime
LABEL org.opencontainers.image.source="https://github.com/wahidyankf/ose-public"
LABEL org.opencontainers.image.description="OSE Platform public site (Phoenix LiveView release)"
RUN apk add --no-cache --upgrade busybox busybox-binsh ssl_client ca-certificates libcrypto3 libssl3 ncurses-libs zlib libstdc++ \
    && addgroup -S app && adduser -S app -G app
WORKDIR /app
COPY --from=build --chown=app:app /src/apps/ose-www/_build/prod/rel/ose_web/ ./
ENV OSE_WEB_PORT=3210 LANG=C.UTF-8
EXPOSE 3210
USER app
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD ["wget", "--quiet", "--tries=1", "--spider", "http://127.0.0.1:3210/readyz"]
CMD ["bin/ose_web", "start"]
