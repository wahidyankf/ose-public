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
end
