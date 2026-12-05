defmodule OseWeb.SiteMeta.Domain.Seo do
  @moduledoc """
  Builds the sitemap (`/sitemap.xml`) and robots (`/robots.txt`) artifacts.
  Pure: the caller supplies the update slugs and the site origin.
  """

  @doc "Sitemap XML covering the landing, about, and every update page."
  @spec sitemap([String.t()], String.t()) :: String.t()
  def sitemap(update_slugs, site_url) do
    urls =
      (["", "/about"] ++ Enum.map(update_slugs, &"/updates/#{&1}"))
      |> Enum.map(fn path -> "    <url><loc>#{site_url}#{path}</loc></url>" end)
      |> Enum.join("\n")

    """
    <?xml version="1.0" encoding="UTF-8"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    #{urls}
    </urlset>
    """
  end

  @doc "Robots text allowing all crawlers and pointing at the sitemap."
  @spec robots(String.t()) :: String.t()
  def robots(site_url) do
    "User-agent: *\nAllow: /\n\nSitemap: #{site_url}/sitemap.xml\n"
  end
end
