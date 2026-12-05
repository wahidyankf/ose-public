defmodule OseWeb.Search.Ports do
  @moduledoc """
  The behaviours the Search application needs from the outside world. Adapters
  under `OseWeb.Search.Adapters` implement them; configuration chooses which.
  """

  use Boundary,
    top_level?: true,
    type: :strict,
    deps: [OseWeb.Search.Domain],
    exports: :all
end
