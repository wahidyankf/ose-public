defmodule OseWeb.SeoTest do
  @moduledoc """
  Unit proof for the SEO rules that no scenario states: sitemap markup is escaped, and a page that is not loaded keeps its
  name in the title. The SEO scenarios run through ExBdd in behaviour_scenarios_test.exs.
  """

  use ExUnit.Case, async: true

  alias OseWeb.SiteMeta.Domain.Seo
  alias OseWebWeb.PageLive

  @home_description "Open-source platform for Sharia-compliant enterprise solutions. Starting with Indonesian regulations, expanding to ERP, fintech, and global markets."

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

  test "a page that is not loaded keeps its name in the title" do
    assert PageLive.meta(:about, nil) == %{
             title: "About | OSE Platform",
             description: @home_description
           }
  end
end
