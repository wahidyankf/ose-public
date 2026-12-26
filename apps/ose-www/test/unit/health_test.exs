defmodule OseWeb.HealthTest do
  @moduledoc """
  Unit proof for the health scenario: the probe answers `ok` without touching
  any bounded context. In-process only.
  """

  use ExUnit.Case, async: true

  import Plug.Test

  # @scenario specs/apps/ose/www/behaviours/backend/health/health.feature: Health endpoint returns ok status
  test "health probe returns ok" do
    request = conn(:get, "/health")
    conn = OseWebWeb.HealthController.call(request, :index)

    assert conn.status == 200
    assert Jason.decode!(conn.resp_body) == %{"status" => "ok"}
  end

  # @scenario specs/apps/ose/www/behaviours/backend/health/health.feature: Readiness answers ready once the about page and an update are loaded
  test "readiness answers 200 ready once the about page and an update are loaded" do
    snapshot = %{about: %{slug: "about"}, updates: [%{slug: "2026-02-04-phase-1"}]}
    request = conn(:get, "/readyz")
    conn = OseWebWeb.HealthController.respond_ready(request, snapshot)

    assert conn.status == 200
    assert Jason.decode!(conn.resp_body) == %{"status" => "ready"}
  end

  # @scenario specs/apps/ose/www/behaviours/backend/health/health.feature: Readiness answers unavailable while no content is loaded
  test "readiness answers 503 while no content is loaded" do
    request = conn(:get, "/readyz")
    conn = OseWebWeb.HealthController.respond_ready(request, %{about: nil, updates: []})

    assert conn.status == 503
    assert Jason.decode!(conn.resp_body) == %{"status" => "unavailable"}
  end
end
