import Config

# The release gate builds the production release (config/prod.exs: GraphQL compiled out, server on) over the fixture
# corpus, so its backend suite asserts the same pages on every run. Only the content source differs from prod.
import_config "prod.exs"

config :ose_web, OseWeb.Content.Adapters.CompiledSnapshot,
  content_dir: Path.expand("../tests/e2e-fixtures/content", __DIR__)
