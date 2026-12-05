defmodule OseWeb.HealthIntegrationTest do
  @moduledoc """
  Integration proof for the health scenario through the full endpoint and
  router. No files, no environment, no clock.
  """

  use ExUnit.Case, async: true

  import Phoenix.ConnTest

  @endpoint OseWebWeb.Endpoint

  # @scenario specs/apps/ose/web/behaviours/backend/health/health.feature: Health endpoint returns ok status
  test "health endpoint answers ok through the router" do
    conn = get(build_conn(), "/health")

    assert conn.status == 200
    assert Jason.decode!(conn.resp_body) == %{"status" => "ok"}
  end
end
