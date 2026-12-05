defmodule OseWeb.Application do
  @moduledoc false

  use Application

  use Boundary, top_level?: true, deps: [OseWebWeb]

  @impl true
  def start(_type, _args) do
    children = [
      {Phoenix.PubSub, name: OseWeb.PubSub},
      OseWebWeb.Endpoint
    ]

    opts = [strategy: :one_for_one, name: OseWeb.Supervisor]
    Supervisor.start_link(children, opts)
  end

  @impl true
  def config_change(changed, _new, removed) do
    OseWebWeb.Endpoint.config_change(changed, removed)
    :ok
  end
end
