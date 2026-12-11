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

  # @scenario specs/apps/ose/web/behaviours/backend/health/health.feature: Readiness answers ready once the about page and an update are loaded
  test "readiness answers 200 once content is loaded" do
    conn = get(build_conn(), "/readyz")

    assert conn.status == 200
    assert Jason.decode!(conn.resp_body) == %{"status" => "ready"}
  end

  # @scenario specs/apps/ose/web/behaviours/backend/health/health.feature: Readiness answers unavailable while no content is loaded
  test "readiness answers 503 after the loaded content is cleared" do
    snapshot = OseWeb.Content.Adapters.SnapshotStore.current()
    OseWeb.Content.Adapters.SnapshotStore.clear()

    try do
      conn = get(build_conn(), "/readyz")
      assert conn.status == 503
    after
      OseWeb.Content.Adapters.SnapshotStore.restore(snapshot)
    end
  end
end
