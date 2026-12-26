defmodule OseWeb.SiteMeta.Ports do
  @moduledoc """
  The behaviours the SiteMeta application needs from the outside world.
  Adapters under `OseWeb.SiteMeta.Adapters` implement them; configuration
  chooses which.
  """

  use Boundary,
    top_level?: true,
    type: :strict,
    deps: [OseWeb.SiteMeta.Domain],
    exports: :all
end
