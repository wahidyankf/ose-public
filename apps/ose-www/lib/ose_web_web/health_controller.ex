defmodule OseWebWeb.HealthController do
  @moduledoc """
  The operations probes. `GET /health` is liveness: it answers `ok` without
  touching any bounded context. `GET /readyz` is readiness: it answers 200 once
  the content snapshot has the about page and at least one update, and 503 until
  then, so a load balancer sends no traffic to a server with no content.
  """

  import Plug.Conn
  import Phoenix.Controller, only: [json: 2]

  @doc false
  @spec init(atom()) :: atom()
  def init(action), do: action

  @doc false
  @spec call(Plug.Conn.t(), atom()) :: Plug.Conn.t()
  def call(conn, :index) do
    conn
    |> put_resp_content_type("application/json")
    |> json(%{status: "ok"})
  end

  def call(conn, :ready), do: respond_ready(conn, OseWeb.Content.snapshot())

  @doc "Answers readiness for `snapshot`: 200 when it is ready, 503 when it is not."
  @spec respond_ready(Plug.Conn.t(), map()) :: Plug.Conn.t()
  def respond_ready(conn, snapshot) do
    if OseWeb.Content.snapshot_ready?(snapshot) do
      json(conn, %{status: "ready"})
    else
      conn
      |> put_status(503)
      |> json(%{status: "unavailable"})
    end
  end
end
