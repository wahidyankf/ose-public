defmodule OseWeb.Content.Ports.Snapshot do
  @moduledoc """
  The snapshot the running content is served from: compiled into the build, published for every read, and checked for
  readiness. The configured adapter under `OseWeb.Content.Adapters` implements it, and
  `config :ose_web, OseWeb.Content, snapshot: ...` chooses which.
  """

  alias OseWeb.Content.Domain.Page

  @type snapshot :: %{about: Page.t() | nil, updates: [Page.t()]}

  @callback current() :: snapshot()
  @callback ready?(snapshot()) :: boolean()
end
