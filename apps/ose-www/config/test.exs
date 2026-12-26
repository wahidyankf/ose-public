import Config

config :ose_web, OseWebWeb.Endpoint,
  http: [ip: {127, 0, 0, 1}, port: 3220, thousand_island_options: [shutdown_timeout: 15_000]],
  secret_key_base: "test-only-not-a-secret-ose-web-test-key-base-0123456789abcdef",
  server: false

config :logger, level: :warning

config :phoenix, :plug_init_mode, :runtime
