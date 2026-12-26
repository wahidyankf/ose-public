import Config

# Production settings read from the environment at boot. Each rule lives in
# OseWeb.RuntimeSettings and fails with a named error when it is violated, so a
# misconfigured server stops here instead of serving with a bad setting.
if config_env() == :prod do
  env = System.get_env()

  unwrap = fn
    {:ok, value} -> value
    {:error, message} -> raise message
  end

  raw_secret = OseWeb.RuntimeSettings.secret_key_base(env)
  secret_key_base = unwrap.(raw_secret)
  raw_port = OseWeb.RuntimeSettings.port(env)
  port = unwrap.(raw_port)
  raw_site = OseWeb.RuntimeSettings.site_url(env)
  site = unwrap.(raw_site)

  config :ose_web, OseWebWeb.Endpoint,
    url: [host: site.host, scheme: site.scheme, port: site.port],
    http: [
      ip: {0, 0, 0, 0},
      port: port,
      # Explicit drain window: 15 seconds, matching OseWeb.RuntimeSettings.drain_window_ms/0.
      thousand_island_options: [shutdown_timeout: 15_000]
    ],
    secret_key_base: secret_key_base

  # Content is read once at boot and served from the snapshot.
  config :ose_web, OseWeb.Content, store: OseWeb.Content.Adapters.SnapshotStore
end
