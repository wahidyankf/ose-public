defmodule OseWebWeb.HealthController do
  @moduledoc """
  The `GET /health` operations probe. Thin: it answers `ok` without touching
  any bounded context.
  """

  import Plug.Conn
  import Phoenix.Controller, only: [json: 2]

  @doc false
  def init(action), do: action

  @doc false
  def call(conn, :index) do
    conn |> put_resp_content_type("application/json") |> json(%{status: "ok"})
  end
end
