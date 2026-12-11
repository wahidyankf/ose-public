import Config

config :ose_web, OseWebWeb.Endpoint,
  http: [ip: {127, 0, 0, 1}, port: 3210, thousand_island_options: [shutdown_timeout: 15_000]],
  check_origin: false,
  code_reloader: true,
  debug_errors: true,
  secret_key_base: "dev-only-not-a-secret-ose-web-local-development-key-base-0123456789",
  watchers: []

config :ose_web, dev_routes: true

config :logger, level: :debug
