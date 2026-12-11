defmodule OseWebWeb.StaticAssetsIntegrationTest do
  @moduledoc """
  Integration proof for the static asset scenarios: the endpoint serves the vendored assets with their content types, cache lifetime, and security headers.
  """

  use ExUnit.Case, async: false

  import Phoenix.ConnTest

  @endpoint OseWebWeb.Endpoint

  # @scenario specs/apps/ose/web/behaviours/backend/static-assets/static-assets.feature: The week-38 update image is served
  test "the week-38 update image is served as png" do
    conn = get(build_conn(), "/images/updates/2026-08-11-week-38-ci-before-after.png")

    assert conn.status == 200
    assert [content_type] = Plug.Conn.get_resp_header(conn, "content-type")
    assert String.starts_with?(content_type, "image/png")
  end

  # @scenario specs/apps/ose/web/behaviours/backend/static-assets/static-assets.feature: The favicon is served
  test "the favicon is served as png" do
    conn = get(build_conn(), "/favicon.png")

    assert conn.status == 200
    assert [content_type] = Plug.Conn.get_resp_header(conn, "content-type")
    assert String.starts_with?(content_type, "image/png")
  end

  # @scenario specs/apps/ose/web/behaviours/backend/static-assets/static-assets.feature: The mermaid script is served from the site origin
  test "the mermaid script is served from the site origin" do
    conn = get(build_conn(), "/js/mermaid.min.js")

    assert conn.status == 200
    assert [content_type] = Plug.Conn.get_resp_header(conn, "content-type")
    assert String.starts_with?(content_type, "text/javascript")
  end

  # @scenario specs/apps/ose/web/behaviours/backend/static-assets/static-assets.feature: Static assets carry a cache lifetime
  test "static assets carry a cache lifetime" do
    conn = get(build_conn(), "/js/mermaid.min.js")

    assert [cache] = Plug.Conn.get_resp_header(conn, "cache-control")
    assert cache =~ ~r/max-age=(\d+)/
    [_, age] = Regex.run(~r/max-age=(\d+)/, cache)
    assert String.to_integer(age) >= 3600
  end

  # @scenario specs/apps/ose/web/behaviours/backend/security/security-headers.feature: Static assets carry the security headers
  test "static assets carry the security headers" do
    conn = get(build_conn(), "/js/mermaid.min.js")

    assert Plug.Conn.get_resp_header(conn, "x-frame-options") == ["SAMEORIGIN"]
    assert [_] = Plug.Conn.get_resp_header(conn, "content-security-policy")
  end
end
