defmodule OseWeb.SeoTest do
  @moduledoc """
  Unit proof for the SEO scenarios: sitemap coverage on the canonical host
  and the permissive robots text. No files, no environment, no clock.
  """

  use ExUnit.Case, async: true

  alias OseWeb.SiteMeta
  alias OseWeb.SiteMeta.Domain.Seo
  alias OseWeb.Test.FakeUpdateSource
  alias OseWeb.Test.Fixtures
  alias OseWebWeb.PageLive

  setup do
    {:ok, source: FakeUpdateSource.handle()}
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Sitemap contains all public pages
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

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Robots.txt allows all crawlers
  test "robots allows all agents and references the sitemap" do
    robots = SiteMeta.robots_txt()

    assert robots =~ "User-agent: *"
    assert robots =~ "Allow: /"
    assert robots =~ "Sitemap: #{SiteMeta.site_url()}/sitemap.xml"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The sitemap lists the updates listing page
  test "the sitemap lists the updates listing page", %{source: source} do
    assert SiteMeta.sitemap_xml(source) =~ "<loc>#{SiteMeta.site_url()}/updates</loc>"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Sitemap update entries carry last-modified dates
  test "each sitemap update entry carries its last-modified date", %{source: source} do
    xml = SiteMeta.sitemap_xml(source)

    assert xml =~
             "<loc>#{SiteMeta.site_url()}/updates/2026-02-06-phase-2</loc><lastmod>2026-02-06</lastmod>"

    assert xml =~
             "<loc>#{SiteMeta.site_url()}/updates/2026-02-04-phase-1</loc><lastmod>2026-02-04</lastmod>"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Sitemap URLs have no trailing slash
  test "no sitemap url ends with a slash", %{source: source} do
    locs =
      ~r{<loc>(.*?)</loc>}
      |> Regex.scan(SiteMeta.sitemap_xml(source), capture: :all_but_first)
      |> List.flatten()

    assert length(locs) == 6
    for loc <- locs, do: refute(String.ends_with?(loc, "/"))
  end

  # Regression: the sitemap writes its URLs into XML, so markup in a slug or the site origin must be escaped.
  test "sitemap escapes markup in its urls" do
    xml =
      Seo.sitemap(
        [%{slug: "a&b", date: nil}],
        "https://example.test/?x=1&y=2"
      )

    assert xml =~ "<loc>https://example.test/?x=1&amp;y=2/updates/a&amp;b</loc>"
    refute xml =~ "a&b<"
  end

  @home_description "Open-source platform for Sharia-compliant enterprise solutions. Starting with Indonesian regulations, expanding to ERP, fintech, and global markets."
  @about_description "Learn about the Open Sharia Enterprise Platform - an open-source (MIT) Sharia-compliant enterprise solutions platform"

  defp phase_two do
    Enum.find(Fixtures.updates(), &(&1.slug == "2026-02-06-phase-2"))
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Each page title ends with the site name
  test "every page title ends with the site name" do
    assert PageLive.meta(:home, nil).title == "OSE Platform"
    assert PageLive.meta(:about, Fixtures.about()).title == "About OSE Platform | OSE Platform"
    assert PageLive.meta(:updates, nil).title == "Updates | OSE Platform"
    assert PageLive.meta(:update, phase_two()).title == "Phase 2 End | OSE Platform"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The home page meta description describes the platform
  test "home meta description describes the platform" do
    assert PageLive.meta(:home, nil).description == @home_description
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The about page meta description comes from its summary
  test "about meta description is its summary" do
    assert PageLive.meta(:about, Fixtures.about()).description == @about_description
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The updates listing has its own meta description
  test "updates listing has its own meta description" do
    assert PageLive.meta(:updates, nil).description ==
             "Weekly and monthly updates on OSE Platform development"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: An update page meta description comes from its summary
  test "update meta description is its summary" do
    assert PageLive.meta(:update, phase_two()).description ==
             "Phase two closes with the enterprise search milestone."
  end

  test "a page that is not loaded keeps its name in the title" do
    assert PageLive.meta(:about, nil) == %{
             title: "About | OSE Platform",
             description: @home_description
           }
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: A page without its own description uses the site description
  test "pages without a description or summary use the site description" do
    assert PageLive.meta(:search, nil).description == @home_description
    assert PageLive.meta(:update, %{phase_two() | summary: nil}).description == @home_description
  end
end
