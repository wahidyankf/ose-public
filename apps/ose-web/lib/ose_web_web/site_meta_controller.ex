defmodule OseWebWeb.SiteMetaController do
  @moduledoc """
  The static SEO artifacts: `GET /feed.xml`, `GET /sitemap.xml`, and
  `GET /robots.txt`. Thin: every action delegates to the SiteMeta facade, and
  each response is publicly cacheable for an hour.
  """

  import Plug.Conn

  alias OseWebWeb.Caching

  @doc false
  @spec init(atom()) :: atom()
  def init(action), do: action

  @doc false
  @spec call(Plug.Conn.t(), atom()) :: Plug.Conn.t()
  def call(conn, :feed) do
    conn
    |> Caching.public(3600)
    |> put_resp_content_type("application/xml", nil)
    |> send_resp(200, OseWeb.SiteMeta.feed_xml())
  end

  @doc false
  def call(conn, :sitemap) do
    conn
    |> Caching.public(3600)
    |> put_resp_content_type("application/xml")
    |> send_resp(200, OseWeb.SiteMeta.sitemap_xml())
  end

  @doc false
  def call(conn, :robots) do
    conn
    |> Caching.public(3600)
    |> put_resp_content_type("text/plain")
    |> send_resp(200, OseWeb.SiteMeta.robots_txt())
  end
end
