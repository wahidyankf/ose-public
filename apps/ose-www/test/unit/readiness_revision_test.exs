defmodule OseWeb.ReadinessRevisionTest do
  @moduledoc """
  Unit proof for the revision header on readiness: a full commit SHA is sent on both answers, nothing else is, the
  liveness answer never carries it, and the readiness route sends the commit this build baked in.
  """

  # Changes the application commit that every readiness answer reads, so this module runs alone.
  use ExUnit.Case, async: false

  import Plug.Conn, only: [get_resp_header: 2]
  import Plug.Test, only: [conn: 2]

  alias OseWebWeb.HealthController

  @sha "0123456789abcdef0123456789abcdef01234567"
  @header "x-ose-web-revision"
  @loaded %{about: %{slug: "about"}, updates: [%{slug: "x"}]}
  @empty %{about: nil, updates: []}

  test "a full commit SHA is sent on the ready answer" do
    request = conn(:get, "/readyz")
    conn = HealthController.respond_ready(request, @loaded, @sha)

    assert conn.status == 200
    assert get_resp_header(conn, @header) == [@sha]
  end

  test "a full commit SHA is sent on the unavailable answer" do
    request = conn(:get, "/readyz")
    conn = HealthController.respond_ready(request, @empty, @sha)

    assert conn.status == 503
    assert get_resp_header(conn, @header) == [@sha]
  end

  test "no header is sent when no commit was built in" do
    for revision <- [nil, ""] do
      request = conn(:get, "/readyz")
      conn = HealthController.respond_ready(request, @loaded, revision)
      assert get_resp_header(conn, @header) == [], inspect(revision)
    end
  end

  test "a value that is not a full lowercase commit SHA is not sent" do
    for revision <- ["main", "0123456", String.upcase(@sha), @sha <> "0", " " <> @sha] do
      request = conn(:get, "/readyz")
      conn = HealthController.put_revision(request, revision)
      assert get_resp_header(conn, @header) == [], inspect(revision)
    end
  end

  test "the readiness route sends the commit the build baked in" do
    previous = Application.get_env(:ose_web, :revision)
    Application.put_env(:ose_web, :revision, @sha)
    on_exit(fn -> Application.put_env(:ose_web, :revision, previous) end)

    request = conn(:get, "/readyz")
    conn = HealthController.call(request, :ready)

    assert get_resp_header(conn, @header) == [@sha]
  end

  test "the liveness answer never carries the header" do
    request = conn(:get, "/health")
    conn = HealthController.call(request, :index)

    assert get_resp_header(conn, @header) == []
  end
end
