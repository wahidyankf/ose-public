defmodule OseWeb.HealthTest do
  @moduledoc """
  Unit proof for the health scenario: the probe answers `ok` without touching
  any bounded context. In-process only.
  """

  use ExUnit.Case, async: true

  import Plug.Test

  # @scenario specs/apps/ose/web/behaviours/backend/health/health.feature: Health endpoint returns ok status
  test "health probe returns ok" do
    conn = conn(:get, "/health") |> OseWebWeb.HealthController.call(:index)

    assert conn.status == 200
    assert Jason.decode!(conn.resp_body) == %{"status" => "ok"}
  end

  # @scenario specs/apps/ose/web/behaviours/backend/health/health.feature: Readiness answers ready once the about page and an update are loaded
  test "readiness answers 200 ready once the about page and an update are loaded" do
    snapshot = %{about: %{slug: "about"}, updates: [%{slug: "2026-02-04-phase-1"}]}
    conn = conn(:get, "/readyz") |> OseWebWeb.HealthController.respond_ready(snapshot)

    assert conn.status == 200
    assert Jason.decode!(conn.resp_body) == %{"status" => "ready"}
  end

  # @scenario specs/apps/ose/web/behaviours/backend/health/health.feature: Readiness answers unavailable while no content is loaded
  test "readiness answers 503 while no content is loaded" do
    conn =
      conn(:get, "/readyz")
      |> OseWebWeb.HealthController.respond_ready(%{about: nil, updates: []})

    assert conn.status == 503
    assert Jason.decode!(conn.resp_body) == %{"status" => "unavailable"}
  end
end
