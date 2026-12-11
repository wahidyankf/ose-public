defmodule OseWeb.SeoTest do
  @moduledoc """
  Unit proof for the SEO scenarios: sitemap coverage on the canonical host
  and the permissive robots text. No files, no environment, no clock.
  """

  use ExUnit.Case, async: true

  alias OseWeb.SiteMeta
  alias OseWeb.Test.FakeUpdateSource

  setup do
    {:ok, source: FakeUpdateSource.handle()}
  end

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: Sitemap contains all public pages
  test "sitemap covers landing, about, and updates on the canonical host", %{source: source} do
    xml = SiteMeta.sitemap_xml(source)
    site = SiteMeta.site_url()

    assert xml =~ "<loc>#{site}</loc>"
    assert xml =~ "<loc>#{site}/about</loc>"
    assert xml =~ "<loc>#{site}/updates/2026-02-06-phase-2</loc>"
    assert xml =~ "<loc>#{site}/updates/2026-02-04-phase-1</loc>"

    for [_, url] <- Regex.scan(~r/<loc>(.*?)<\/loc>/, xml) do
      assert url =~ "www.oseplatform.com"
    end
  end

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: Robots.txt allows all crawlers
  test "robots allows all agents and references the sitemap" do
    robots = SiteMeta.robots_txt()

    assert robots =~ "User-agent: *"
    assert robots =~ "Allow: /"
    assert robots =~ "Sitemap: #{SiteMeta.site_url()}/sitemap.xml"
  end

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: The sitemap lists the updates listing page
  test "the sitemap lists the updates listing page", %{source: source} do
    assert SiteMeta.sitemap_xml(source) =~ "<loc>#{SiteMeta.site_url()}/updates</loc>"
  end

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: Sitemap update entries carry last-modified dates
  test "each sitemap update entry carries its last-modified date", %{source: source} do
    xml = SiteMeta.sitemap_xml(source)

    assert xml =~
             "<loc>#{SiteMeta.site_url()}/updates/2026-02-06-phase-2</loc><lastmod>2026-02-06</lastmod>"

    assert xml =~
             "<loc>#{SiteMeta.site_url()}/updates/2026-02-04-phase-1</loc><lastmod>2026-02-04</lastmod>"
  end

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: Sitemap URLs have no trailing slash
  test "no sitemap url ends with a slash", %{source: source} do
    locs =
      Regex.scan(~r{<loc>(.*?)</loc>}, SiteMeta.sitemap_xml(source), capture: :all_but_first)
      |> List.flatten()

    assert length(locs) == 5
    for loc <- locs, do: refute(String.ends_with?(loc, "/"))
  end
end
