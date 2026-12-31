defmodule OseWebWeb.HealthController do
  @moduledoc """
  The operations probes. `GET /health` is liveness: it answers `ok` without
  touching any bounded context. `GET /readyz` is readiness: it answers 200 once
  the content snapshot has the about page and at least one update, and 503 until
  then, so a load balancer sends no traffic to a server with no content. Both
  readiness answers name the commit the image was built from, in the
  `x-ose-web-revision` header, when the build baked one in.
  """

  import Plug.Conn
  import Phoenix.Controller, only: [json: 2]

  @revision_header "x-ose-web-revision"

  # The commit the image was built from (config/config.exs). Nil or empty outside an image build.
  @revision Application.compile_env(:ose_web, :revision)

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

  @doc """
  Answers readiness for `snapshot`: 200 when it is ready, 503 when it is not.
  Either answer names `revision`, the commit the image was built from, when it is a full commit SHA.
  """
  @spec respond_ready(Plug.Conn.t(), map(), String.t() | nil) :: Plug.Conn.t()
  def respond_ready(conn, snapshot, revision \\ @revision) do
    conn = put_revision(conn, revision)

    if OseWeb.Content.snapshot_ready?(snapshot) do
      json(conn, %{status: "ready"})
    else
      conn
      |> put_status(503)
      |> json(%{status: "unavailable"})
    end
  end

  @doc "Sends the revision header when `revision` is a full lowercase commit SHA, and no header otherwise."
  @spec put_revision(Plug.Conn.t(), String.t() | nil) :: Plug.Conn.t()
  def put_revision(conn, revision) when is_binary(revision) do
    if String.match?(revision, ~r/\A[0-9a-f]{40}\z/) do
      put_resp_header(conn, @revision_header, revision)
    else
      conn
    end
  end

  def put_revision(conn, nil), do: conn
end
