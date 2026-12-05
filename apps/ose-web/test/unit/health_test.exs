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
end
