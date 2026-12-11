defmodule OseWebWeb.CachingTest do
  @moduledoc """
  Unit proof for the cache-control helper the feed, sitemap, robots, and static assets share. In-process only.
  """

  use ExUnit.Case, async: true

  import Plug.Conn
  import Plug.Test

  alias OseWebWeb.Caching

  # @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: The feed response is cacheable
  test "the feed response carries a public max-age" do
    conn = conn(:get, "/feed.xml") |> Caching.public(3600)
    assert get_resp_header(conn, "cache-control") == ["public, max-age=3600"]
  end

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: The sitemap and robots responses are cacheable
  test "the sitemap and robots responses carry a public max-age" do
    for path <- ["/sitemap.xml", "/robots.txt"] do
      conn = conn(:get, path) |> Caching.public(3600)
      assert get_resp_header(conn, "cache-control") == ["public, max-age=3600"]
    end
  end

  # @scenario specs/apps/ose/web/behaviours/backend/static-assets/static-assets.feature: Static assets carry a cache lifetime
  test "static assets carry the cache lifetime the plug is configured with" do
    assert OseWebWeb.StaticAssets.cache_control() == "public, max-age=3600"
  end
end
