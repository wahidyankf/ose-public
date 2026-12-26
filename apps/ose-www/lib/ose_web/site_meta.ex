defmodule OseWeb.SiteMeta do
  @moduledoc """
  The SiteMeta bounded context: RSS feed, sitemap, and robots artifacts.

  This module is the context's application-service facade. Controllers call
  only this module. The update source comes from application configuration
  under `config :ose_web, OseWeb.SiteMeta`, and the canonical origin from the
  `OSE_WEB_SITE_URL` environment variable (falling back to the configured
  `:site_url`), read at call time so tests can set it per case.
  """

  # One boundary per bounded context: the facade and its adapters share it.
  # SiteMeta observes Content only through the Content facade (the sibling
  # dep); sibling internals stay unreachable.
  use Boundary,
    top_level?: true,
    type: :strict,
    deps: [OseWeb.Content, OseWeb.SiteMeta.Domain, OseWeb.SiteMeta.Ports],
    exports: [{OseWeb.SiteMeta.Domain, []}, {OseWeb.SiteMeta.Ports, []}]

  alias OseWeb.SiteMeta.Domain.Feed
  alias OseWeb.SiteMeta.Domain.Seo
  alias OseWeb.SiteMeta.Ports.PageSource

  @default_site_url "https://www.oseplatform.com"

  @doc "The configured adapter for the SiteMeta update-source port."
  @spec adapter() :: module()
  def adapter do
    :ose_web
    |> Application.fetch_env!(__MODULE__)
    |> Keyword.fetch!(:page_source)
  end

  @doc "RSS 2.0 feed XML for published updates."
  @spec feed_xml(PageSource.handle()) :: String.t()
  def feed_xml(source \\ %{adapter: adapter()}) do
    source
    |> PageSource.all_updates()
    |> Feed.build(site_url())
  end

  @doc "Sitemap XML covering the landing, about, and update pages."
  @spec sitemap_xml(PageSource.handle()) :: String.t()
  def sitemap_xml(source \\ %{adapter: adapter()}) do
    source
    |> PageSource.all_updates()
    |> Seo.sitemap(site_url())
  end

  @doc "The browser title for a page named `name`, or the site name alone for the home page."
  @spec page_title(String.t() | nil) :: String.t()
  def page_title(name), do: Seo.page_title(name)

  @doc "The description every page without its own description carries."
  @spec site_description() :: String.t()
  def site_description, do: Seo.site_description()

  @doc "Robots text allowing all crawlers, pointing at the sitemap."
  @spec robots_txt() :: String.t()
  def robots_txt, do: Seo.robots(site_url())

  @doc "The canonical site origin artifacts and links are built from."
  @spec site_url() :: String.t()
  def site_url do
    System.get_env("OSE_WEB_SITE_URL") ||
      Application.get_env(:ose_web, :site_url, @default_site_url)
  end
end
