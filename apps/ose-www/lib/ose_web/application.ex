defmodule OseWeb.Application do
  @moduledoc false

  use Application

  use Boundary,
    top_level?: true,
    type: :strict,
    deps: [OseWebWeb, Phoenix.PubSub, Supervisor]

  @impl Application
  def start(_, _) do
    children = [
      {Phoenix.PubSub, name: OseWeb.PubSub},
      OseWebWeb.Endpoint
    ]

    opts = [strategy: :one_for_one, name: OseWeb.Supervisor]
    Supervisor.start_link(children, opts)
  end

  @impl Application
  def config_change(changed, _, removed) do
    OseWebWeb.Endpoint.config_change(changed, removed)
    :ok
  end
end
