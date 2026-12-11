defmodule OseWebWeb.SecurityHeadersIntegrationTest do
  @moduledoc """
  Integration proof for the security header scenarios: every response class the endpoint serves carries the six headers.
  """

  use ExUnit.Case, async: false

  import Phoenix.ConnTest

  @endpoint OseWebWeb.Endpoint

  @headers %{
    "referrer-policy" => "strict-origin-when-cross-origin",
    "strict-transport-security" => "max-age=63072000",
    "x-content-type-options" => "nosniff",
    "x-frame-options" => "SAMEORIGIN",
    "x-xss-protection" => "1; mode=block"
  }

  defp assert_security_headers(conn) do
    for {name, value} <- @headers do
      assert Plug.Conn.get_resp_header(conn, name) == [value], "#{name} on #{conn.request_path}"
    end

    assert [csp] = Plug.Conn.get_resp_header(conn, "content-security-policy")
    assert csp =~ "script-src 'self'"
  end

  # @scenario specs/apps/ose/web/behaviours/backend/security/security-headers.feature: Pages carry the security headers
  test "pages carry the security headers" do
    assert_security_headers(get(build_conn(), "/about"))
  end

  # @scenario specs/apps/ose/web/behaviours/backend/security/security-headers.feature: Feed, sitemap, robots, and health responses carry the security headers
  test "feed, sitemap, robots, and health responses carry the security headers" do
    for path <- ["/feed.xml", "/sitemap.xml", "/robots.txt", "/health"] do
      assert_security_headers(get(build_conn(), path))
    end
  end

  # @scenario specs/apps/ose/web/behaviours/backend/security/security-headers.feature: Unknown URLs carry the security headers
  test "unknown urls carry the security headers" do
    assert_security_headers(get(build_conn(), "/no-such-page"))
  end
end
