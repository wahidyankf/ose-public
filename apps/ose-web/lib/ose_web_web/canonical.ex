defmodule OseWebWeb.Canonical do
  @moduledoc "The canonical address of a page: the site origin plus the page's bare path."

  @doc "The canonical URL for `path` under `site_url`."
  @spec url(String.t(), String.t()) :: String.t()
  def url(site_url, path), do: site_url <> path
end
