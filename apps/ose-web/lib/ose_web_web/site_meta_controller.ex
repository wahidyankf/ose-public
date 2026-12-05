defmodule OseWebWeb.SiteMetaController do
  @moduledoc """
  The static SEO artifacts: `GET /feed.xml`, `GET /sitemap.xml`, and
  `GET /robots.txt`. Thin: every action delegates to the SiteMeta facade.
  """

  import Plug.Conn

  @doc false
  def init(action), do: action

  @doc false
  def call(conn, :feed) do
    conn
    |> put_resp_content_type("application/rss+xml")
    |> send_resp(200, OseWeb.SiteMeta.feed_xml())
  end

  @doc false
  def call(conn, :sitemap) do
    conn
    |> put_resp_content_type("application/xml")
    |> send_resp(200, OseWeb.SiteMeta.sitemap_xml())
  end

  @doc false
  def call(conn, :robots) do
    conn
    |> put_resp_content_type("text/plain")
    |> send_resp(200, OseWeb.SiteMeta.robots_txt())
  end
end
