defmodule OseWebWeb do
  @moduledoc """
  The web entrypoint: endpoint, router, LiveViews, GraphQL schema, and
  controllers. Depends only on the bounded-context facades, never on ports or
  adapters.
  """

  # Strict: a library the web layer calls must be listed in `deps`, or the compile
  # fails. Framework macros expand into calls this list names explicitly.
  use Boundary,
    type: :strict,
    deps: [
      OseWeb.Content,
      OseWeb.Search,
      OseWeb.SiteMeta,
      Phoenix,
      Phoenix.LiveView,
      Phoenix.Component,
      Phoenix.Component.Declarative,
      Phoenix.HTML,
      Phoenix.PubSub,
      Plug,
      Absinthe,
      Absinthe.Plug,
      Logger
    ],
    exports: :all
end
