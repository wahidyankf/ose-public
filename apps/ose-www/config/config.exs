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

# The commit the image was built from. The image build sets OSE_WEB_REVISION, and it is read here at compile
# time, so the release carries it. Outside an image build it is empty, and readiness sends no revision header.
config :ose_web, revision: System.get_env("OSE_WEB_REVISION")

config :logger, :default_formatter,
  format: "$time $metadata[$level] $message\n",
  metadata: [:request_id]

import_config "#{config_env()}.exs"
