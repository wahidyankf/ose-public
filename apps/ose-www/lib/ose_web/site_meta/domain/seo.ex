defmodule OseWeb.SiteMeta.Domain.Seo do
  @moduledoc """
  Builds the sitemap (`/sitemap.xml`) and robots (`/robots.txt`) artifacts.
  Pure: the caller supplies the update entries and the site origin. Every URL is
  bare (no trailing slash), and each update carries its date as `lastmod`.
  """

  alias OseWeb.SiteMeta.Domain.Xml

  @type update :: %{required(:slug) => String.t(), required(:date) => DateTime.t() | nil}

  @site_name "OSE Platform"
  @site_description "Open-source platform for Sharia-compliant enterprise solutions. Starting with Indonesian regulations, expanding to ERP, fintech, and global markets."

  @doc "The description a page carries when it has none of its own."
  @spec site_description() :: String.t()
  def site_description, do: @site_description

  @doc "The browser title: the page name and the site name, or the site name alone for the home page."
  @spec page_title(String.t() | nil) :: String.t()
  def page_title(nil), do: @site_name
  def page_title(name), do: "#{name} | #{@site_name}"

  @doc "Sitemap XML covering the landing, the about page, the updates listing, and every update."
  @spec sitemap([update()], String.t()) :: String.t()
  def sitemap(updates, site_url) do
    fixed = [url(site_url, "", nil), url(site_url, "/about", nil), url(site_url, "/updates", nil)]
    dynamic = Enum.map(updates, &url(site_url, "/updates/#{&1.slug}", &1.date))

    entries = Enum.map_join(fixed ++ dynamic, "\n", &"    #{&1}")

    """
    <?xml version="1.0" encoding="UTF-8"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    #{entries}
    </urlset>
    """
  end

  @doc "Robots text allowing all crawlers and pointing at the sitemap."
  @spec robots(String.t()) :: String.t()
  def robots(site_url) do
    "User-agent: *\nAllow: /\n\nSitemap: #{site_url}/sitemap.xml\n"
  end

  defp url(site_url, path, date) do
    "<url><loc>#{Xml.escape("#{site_url}#{path}")}</loc>#{lastmod(date)}</url>"
  end

  defp lastmod(%DateTime{} = date) do
    iso_date =
      date
      |> DateTime.to_date()
      |> Date.to_iso8601()

    "<lastmod>#{iso_date}</lastmod>"
  end

  defp lastmod(_), do: ""
end
