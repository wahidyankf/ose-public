import Config

# The Playwright homes boot the app in this environment: a real listener on
# the e2e port with the fixture content directory below. `mix phx.server`
# starts the endpoint because `server` is true here.
config :ose_web, OseWebWeb.Endpoint,
  http: [ip: {127, 0, 0, 1}, port: 3220],
  secret_key_base: "e2e-only-not-a-secret-ose-web-e2e-key-base-0123456789abcdef",
  server: true

config :logger, level: :warning

config :phoenix, :plug_init_mode, :runtime
