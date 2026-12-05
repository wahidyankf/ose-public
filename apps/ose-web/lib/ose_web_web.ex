defmodule OseWebWeb do
  @moduledoc """
  The web entrypoint: endpoint, router, LiveViews, GraphQL schema, and
  controllers. Depends only on the bounded-context facades, never on ports or
  adapters.
  """

  # No `type: :strict`: LiveView and Absinthe macros expand into framework calls
  # this boundary documents but does not enumerate. Calls into other bounded
  # contexts still go through `deps`.
  use Boundary,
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
      Absinthe.Plug
    ],
    exports: :all
end
