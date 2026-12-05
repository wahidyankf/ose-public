defmodule OseWeb.Content.Ports do
  @moduledoc """
  The behaviours the Content application needs from the outside world. Adapters
  under `OseWeb.Content.Adapters` implement them; configuration chooses which.
  """

  use Boundary, top_level?: true, type: :strict, deps: [OseWeb.Content.Domain], exports: :all
end
