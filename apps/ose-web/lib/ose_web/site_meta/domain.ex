defmodule OseWeb.SiteMeta.Domain do
  @moduledoc """
  The SiteMeta domain: RSS feed, sitemap, and robots builders over loaded
  pages. Pure: the caller supplies pages and the site origin.
  """

  use Boundary, top_level?: true, type: :strict, deps: [], exports: :all
end
