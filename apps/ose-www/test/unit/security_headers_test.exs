defmodule OseWebWeb.SecurityHeadersTest do
  @moduledoc """
  Unit proof for the endpoint-level security header plug: the header set is the ayokoding-www set, and the plug applies it to any response.
  """

  use ExUnit.Case, async: true

  import Plug.Conn
  import Plug.Test

  alias OseWebWeb.SecurityHeaders

  defp applied(path) do
    request = conn(:get, path)

    request
    |> SecurityHeaders.call([])
    |> put_status(200)
  end

  defp assert_headers(conn) do
    assert get_resp_header(conn, "referrer-policy") == ["strict-origin-when-cross-origin"]
    assert get_resp_header(conn, "strict-transport-security") == ["max-age=63072000"]
    assert get_resp_header(conn, "x-content-type-options") == ["nosniff"]
    assert get_resp_header(conn, "x-frame-options") == ["SAMEORIGIN"]
    assert get_resp_header(conn, "x-xss-protection") == ["1; mode=block"]
    assert [csp] = get_resp_header(conn, "content-security-policy")
    assert csp =~ "script-src 'self'"
    refute csp =~ "googletagmanager"
  end

  test "the plug initialises with its options unchanged" do
    assert SecurityHeaders.init([]) == []
  end

  test "the header set holds the six security headers" do
    assert length(SecurityHeaders.headers()) == 6
  end

  test "the browser pipeline carries the same header set as the endpoint plug" do
    assert OseWebWeb.Router.browser_security_headers() == Map.new(SecurityHeaders.headers())
  end

  # @scenario specs/apps/ose/www/behaviours/backend/security/security-headers.feature: Pages carry the security headers
  test "pages carry the security headers" do
    assert_headers(applied("/about"))
  end

  # @scenario specs/apps/ose/www/behaviours/backend/security/security-headers.feature: Feed, sitemap, robots, and health responses carry the security headers
  test "feed, sitemap, robots, and health responses carry the security headers" do
    for path <- ["/feed.xml", "/sitemap.xml", "/robots.txt", "/health"],
        do: assert_headers(applied(path))
  end

  # @scenario specs/apps/ose/www/behaviours/backend/security/security-headers.feature: Unknown URLs carry the security headers
  test "unknown urls carry the security headers" do
    assert_headers(applied("/no-such-page"))
  end

  # @scenario specs/apps/ose/www/behaviours/backend/security/security-headers.feature: Static assets carry the security headers
  test "static assets carry the security headers" do
    assert_headers(applied("/js/mermaid.min.js"))
  end
end
