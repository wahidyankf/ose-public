defmodule OseWeb.Test.Behaviour.Unit.SeoSteps do
  @moduledoc """
  Unit steps for the SEO feature, in process: the sitemap and robots text built from an in-memory update source, the
  sitemap and robots controller responses, and the page titles and descriptions the page metadata builds.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Plug.Conn
  import Plug.Test

  alias OseWeb.SiteMeta
  alias OseWeb.Test.FakeUpdateSource
  alias OseWeb.Test.Fixtures
  alias OseWebWeb.PageLive
  alias OseWebWeb.SiteMetaController

  @home_description "Open-source platform for Sharia-compliant enterprise solutions. Starting with Indonesian regulations, expanding to ERP, fintech, and global markets."

  step "the content repository contains public pages", context do
    Map.put(context, :source, FakeUpdateSource.handle())
  end

  step "the sitemap is generated", context do
    Map.put(context, :xml, SiteMeta.sitemap_xml(context.source))
  end

  step "the sitemap contains a URL for the landing page", context do
    assert context.xml =~ "<loc>#{SiteMeta.site_url()}</loc>"
    context
  end

  step "the sitemap contains a URL for the about page", context do
    assert context.xml =~ "<loc>#{SiteMeta.site_url()}/about</loc>"
    context
  end

  step "the sitemap contains URLs for all update pages", context do
    assert context.xml =~ "<loc>#{SiteMeta.site_url()}/updates/2026-02-06-phase-2</loc>"
    assert context.xml =~ "<loc>#{SiteMeta.site_url()}/updates/2026-02-04-phase-1</loc>"
    context
  end

  step "every sitemap URL is on the canonical host {string}", %{args: [host]} = context do
    for [_, url] <- Regex.scan(~r/<loc>(.*?)<\/loc>/, context.xml) do
      assert url =~ host
    end

    context
  end

  step "the sitemap contains a URL for the updates page", context do
    assert context.xml =~ "<loc>#{SiteMeta.site_url()}/updates</loc>"
    context
  end

  step "each sitemap update entry has a last-modified date", context do
    site = SiteMeta.site_url()

    assert context.xml =~
             "<loc>#{site}/updates/2026-02-06-phase-2</loc><lastmod>2026-02-06</lastmod>"

    assert context.xml =~
             "<loc>#{site}/updates/2026-02-04-phase-1</loc><lastmod>2026-02-04</lastmod>"

    context
  end

  step "no sitemap URL ends with a slash", context do
    locs =
      ~r{<loc>(.*?)</loc>}
      |> Regex.scan(context.xml, capture: :all_but_first)
      |> List.flatten()

    assert length(locs) == 6
    for loc <- locs, do: refute(String.ends_with?(loc, "/"))
    context
  end

  step "the robots.txt is generated", context do
    Map.put(context, :robots, SiteMeta.robots_txt())
  end

  step "it allows all user agents", context do
    assert context.robots =~ "User-agent: *"
    assert context.robots =~ "Allow: /"
    context
  end

  step "it references the sitemap URL", context do
    assert context.robots =~ "Sitemap: #{SiteMeta.site_url()}/sitemap.xml"
    context
  end

  step "the sitemap URL is on the canonical host {string}", %{args: [host]} = context do
    assert URI.parse("#{SiteMeta.site_url()}/sitemap.xml").host == host
    context
  end

  step "a visitor requests the path {string}", %{args: [path]} = context do
    case path do
      "/sitemap.xml" ->
        Map.put(context, :response, SiteMetaController.call(conn(:get, path), :sitemap))

      "/robots.txt" ->
        Map.put(context, :response, SiteMetaController.call(conn(:get, path), :robots))

      _ ->
        Map.put(context, :page, page(path))
    end
  end

  step "the path response has a max-age of {int} seconds", %{args: [age]} = context do
    assert get_resp_header(context.response, "cache-control") == ["public, max-age=#{age}"]
    context
  end

  step "the path response has the title {string}", %{args: [title]} = context do
    {key, data} = context.page
    assert PageLive.meta(key, data).title == title
    context
  end

  step "the path response has the meta description {string}", %{args: [description]} = context do
    {key, data} = context.page
    assert PageLive.meta(key, data).description == description
    # An update without a summary falls back to the site description.
    assert PageLive.meta(:update, %{phase_two() | summary: nil}).description == @home_description
    context
  end

  defp page("/"), do: {:home, nil}
  defp page("/about"), do: {:about, Fixtures.about()}
  defp page("/updates"), do: {:updates, nil}
  defp page("/search"), do: {:search, nil}
  defp page("/updates/" <> slug), do: {:update, Enum.find(Fixtures.updates(), &(&1.slug == slug))}

  defp phase_two, do: Enum.find(Fixtures.updates(), &(&1.slug == "2026-02-06-phase-2"))
end
