defmodule OseWeb.ReadinessRevisionIntegrationTest do
  @moduledoc """
  Integration proof that the readiness route, through the endpoint and router, sends the commit the build baked in. The
  unit layer reads no application configuration, so this layer sets the commit and restores it when the test ends.
  """

  use ExUnit.Case, async: false

  import Phoenix.ConnTest
  import Plug.Conn, only: [get_resp_header: 2]

  @endpoint OseWebWeb.Endpoint
  @sha "0123456789abcdef0123456789abcdef01234567"

  test "the readiness route sends the commit the build baked in" do
    previous = Application.get_env(:ose_web, :revision)
    Application.put_env(:ose_web, :revision, @sha)
    on_exit(fn -> Application.put_env(:ose_web, :revision, previous) end)

    conn = get(build_conn(), "/readyz")

    assert get_resp_header(conn, "x-ose-web-revision") == [@sha]
  end
end
