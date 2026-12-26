import Config

# A fresh secret per boot: the e2e servers hold no session that outlives a run.
secret_key_base =
  64
  |> :crypto.strong_rand_bytes()
  |> Base.encode64()

# The Playwright homes boot the app in this environment: a real listener on
# the e2e port with the fixture content directory below. `mix phx.server`
# starts the endpoint because `server` is true here.
config :ose_web, OseWebWeb.Endpoint,
  http: [ip: {127, 0, 0, 1}, port: 3220, thousand_island_options: [shutdown_timeout: 15_000]],
  secret_key_base: secret_key_base,
  server: true

# The e2e servers serve from the boot snapshot, the same store production uses.
config :ose_web, OseWeb.Content, store: OseWeb.Content.Adapters.SnapshotStore

config :logger, level: :warning

config :phoenix, :plug_init_mode, :runtime
