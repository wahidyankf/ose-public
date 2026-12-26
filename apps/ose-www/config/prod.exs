import Config

# Production settings that are fixed at build time. Everything read from the
# environment (secret key base, port, site URL) is in config/runtime.exs, so the
# release carries no secret and no host. The GraphQL endpoint is compiled out.
config :ose_web, OseWebWeb.Endpoint, server: true

config :ose_web, graphql_enabled: false

config :logger, level: :info
