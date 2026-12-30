import Config

config :ose_web, OseWebWeb.Endpoint,
  url: [host: "localhost"],
  adapter: Bandit.PhoenixAdapter,
  render_errors: [
    formats: [html: OseWebWeb.ErrorHTML, json: OseWebWeb.ErrorJSON],
    layout: false
  ],
  pubsub_server: OseWeb.PubSub,
  live_view: [signing_salt: "ose-web-live-view"]

config :ose_web, OseWeb.Content,
  store: OseWeb.Content.Adapters.SnapshotStore,
  snapshot: OseWeb.Content.Adapters.SnapshotStore

# The site content is compiled into the build from this directory (OseWeb.Content.Adapters.CompiledSnapshot).
config :ose_web, OseWeb.Content.Adapters.CompiledSnapshot,
  content_dir: Path.expand("../priv/content", __DIR__)

config :ose_web, OseWeb.Search, page_source: OseWeb.Search.Adapters.ContentSource

config :ose_web, OseWeb.SiteMeta, page_source: OseWeb.SiteMeta.Adapters.ContentSource

config :logger, :default_formatter,
  format: "$time $metadata[$level] $message\n",
  metadata: [:request_id]

import_config "#{config_env()}.exs"
