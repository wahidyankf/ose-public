defmodule OseWeb.Application do
  @moduledoc false

  use Application

  use Boundary,
    top_level?: true,
    type: :strict,
    deps: [OseWebWeb, OseWeb.Content, Phoenix.PubSub, Supervisor]

  @impl true
  def start(_type, _args) do
    # Content is read once here (C-11); readiness reports 503 until it has an
    # about page and at least one update.
    _snapshot = OseWeb.Content.load_snapshot()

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
