defmodule OseWebWeb.SeoArtifactsIntegrationTest do
  @moduledoc """
  Integration proof for the sitemap, robots, and feed artifacts through the endpoint over the loaded content: coverage, dates, bare URLs, and cache headers.
  """

  use ExUnit.Case, async: false

  import Phoenix.ConnTest

  @endpoint OseWebWeb.Endpoint

  alias OseWeb.Content.Adapters.SnapshotStore

  defp sitemap, do: get(build_conn(), "/sitemap.xml") |> Map.fetch!(:resp_body)

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: The sitemap lists the updates listing page
  test "the sitemap lists the updates listing page" do
    assert sitemap() =~ "<loc>#{OseWeb.SiteMeta.site_url()}/updates</loc>"
  end

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: Sitemap update entries carry last-modified dates
  test "sitemap update entries carry last-modified dates" do
    site = Regex.escape(OseWeb.SiteMeta.site_url())

    assert sitemap() =~
             ~r/<loc>#{site}\/updates\/[^<]+<\/loc><lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/
  end

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: Sitemap URLs have no trailing slash
  test "no sitemap url ends with a slash" do
    locs = Regex.scan(~r{<loc>(.*?)</loc>}, sitemap(), capture: :all_but_first) |> List.flatten()

    assert locs != []
    for loc <- locs, do: refute(String.ends_with?(loc, "/"))
  end

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: The sitemap and robots responses are cacheable
  test "the sitemap and robots responses carry a cache lifetime" do
    for path <- ["/sitemap.xml", "/robots.txt"] do
      assert [cache] = Plug.Conn.get_resp_header(get(build_conn(), path), "cache-control")
      assert cache =~ "max-age=3600"
    end
  end

  # @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: Feed item links and guids are bare URLs
  test "feed item links and guids are bare urls" do
    feed = get(build_conn(), "/feed.xml") |> Map.fetch!(:resp_body)

    urls =
      Regex.scan(~r{<(link|guid)>(.*?)</\1>}, feed, capture: :all_but_first)
      |> Enum.map(&Enum.at(&1, 1))

    assert Enum.any?(urls, &String.contains?(&1, "/updates/"))
    for url <- urls, do: refute(String.ends_with?(url, "/"))
  end

  # @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: The feed response is cacheable
  test "the feed response carries a cache lifetime" do
    assert [cache] = Plug.Conn.get_resp_header(get(build_conn(), "/feed.xml"), "cache-control")
    assert cache =~ "max-age=3600"
  end

  test "snapshot is available to the seo artifacts" do
    assert SnapshotStore.ready?(SnapshotStore.current())
  end
end
