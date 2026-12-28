defmodule OseWeb.Test.Behaviour.Integration.SeoSteps do
  @moduledoc """
  Integration steps for the SEO feature: the sitemap and robots text served over HTTP.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.ConnTest

  alias OseWeb.SiteMeta

  @endpoint OseWebWeb.Endpoint

  step "the content repository contains public pages", context do
    context
  end

  step "the sitemap is generated", context do
    conn = get(build_conn(), "/sitemap.xml")
    assert conn.status == 200
    Map.put(context, :response, conn)
  end

  step "the sitemap contains a URL for the landing page", context do
    assert context.response.resp_body =~ "<loc>https://www.oseplatform.com</loc>"
    context
  end

  step "the sitemap contains a URL for the about page", context do
    assert context.response.resp_body =~ "<loc>https://www.oseplatform.com/about</loc>"
    context
  end

  step "the sitemap contains URLs for all update pages", context do
    assert context.response.resp_body =~
             "<loc>https://www.oseplatform.com/updates/2026-02-08-phase-0</loc>"

    context
  end

  step "every sitemap URL is on the canonical host {string}", %{args: [host]} = context do
    for [_, url] <- Regex.scan(~r/<loc>(.*?)<\/loc>/, context.response.resp_body) do
      assert url =~ host
    end

    context
  end

  step "the sitemap contains a URL for the updates page", context do
    assert context.response.resp_body =~ "<loc>#{SiteMeta.site_url()}/updates</loc>"
    context
  end

  step "each sitemap update entry has a last-modified date", context do
    site = Regex.escape(SiteMeta.site_url())

    assert context.response.resp_body =~
             ~r/<loc>#{site}\/updates\/[^<]+<\/loc><lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/

    context
  end

  step "no sitemap URL ends with a slash", context do
    locs =
      ~r{<loc>(.*?)</loc>}
      |> Regex.scan(context.response.resp_body, capture: :all_but_first)
      |> List.flatten()

    assert locs != []
    for loc <- locs, do: refute(String.ends_with?(loc, "/"))
    context
  end

  step "the path response has the title {string}", %{args: [title]} = context do
    html = html_response(context.response, 200)
    assert html =~ "<title>#{title}</title>"
    context
  end

  step "the path response has the meta description {string}", %{args: [description]} = context do
    html = html_response(context.response, 200)
    assert html =~ ~s(<meta name="description" content="#{description}")
    context
  end

  step "the robots.txt is generated", context do
    conn = get(build_conn(), "/robots.txt")
    assert conn.status == 200
    Map.put(context, :response, conn)
  end

  step "it allows all user agents", context do
    assert context.response.resp_body =~ "User-agent: *"
    context
  end

  step "it references the sitemap URL", context do
    assert context.response.resp_body =~ "Sitemap: https://www.oseplatform.com/sitemap.xml"
    context
  end

  step "the sitemap URL is on the canonical host {string}", %{args: [host]} = context do
    assert context.response.resp_body =~ "Sitemap: https://#{host}/sitemap.xml"
    context
  end
end
