defmodule OseWebWeb.SeoArtifactsIntegrationTest do
  @moduledoc """
  Integration proof for the sitemap, robots, and feed artifacts through the endpoint over the loaded content: coverage, dates, bare URLs, and cache headers.
  """

  use ExUnit.Case, async: false

  import Phoenix.ConnTest

  alias OseWeb.Content.Adapters.SnapshotStore

  @endpoint OseWebWeb.Endpoint

  defp sitemap do
    build_conn()
    |> get("/sitemap.xml")
    |> Map.fetch!(:resp_body)
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The sitemap lists the updates listing page
  test "the sitemap lists the updates listing page" do
    assert sitemap() =~ "<loc>#{OseWeb.SiteMeta.site_url()}/updates</loc>"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Sitemap update entries carry last-modified dates
  test "sitemap update entries carry last-modified dates" do
    site = Regex.escape(OseWeb.SiteMeta.site_url())

    assert sitemap() =~
             ~r/<loc>#{site}\/updates\/[^<]+<\/loc><lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Sitemap URLs have no trailing slash
  test "no sitemap url ends with a slash" do
    locs =
      ~r{<loc>(.*?)</loc>}
      |> Regex.scan(sitemap(), capture: :all_but_first)
      |> List.flatten()

    assert locs != []
    for loc <- locs, do: refute(String.ends_with?(loc, "/"))
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The sitemap and robots responses are cacheable
  test "the sitemap and robots responses carry a cache lifetime" do
    for path <- ["/sitemap.xml", "/robots.txt"] do
      assert [cache] =
               build_conn()
               |> get(path)
               |> Plug.Conn.get_resp_header("cache-control")

      assert cache =~ "max-age=3600"
    end
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: The feed response is cacheable
  test "the feed response carries a cache lifetime" do
    assert [cache] =
             build_conn()
             |> get("/feed.xml")
             |> Plug.Conn.get_resp_header("cache-control")

    assert cache =~ "max-age=3600"
  end

  test "snapshot is available to the seo artifacts" do
    assert SnapshotStore.ready?(SnapshotStore.current())
  end
end
