defmodule OseWebWeb.Router do
  use Phoenix.Router, helpers: false

  import Phoenix.LiveView.Router

  pipeline :browser do
    plug(:accepts, ["html"])
    plug(:fetch_session)
    plug(:fetch_live_flash)
    plug(:put_root_layout, html: {OseWebWeb.Layouts, :root})
    plug(:protect_from_forgery)
    plug(:put_secure_browser_headers)
  end

  pipeline :api do
    plug(:accepts, ["json"])
  end

  scope "/", OseWebWeb do
    pipe_through(:browser)

    live("/", PageLive, :home)
    live("/about", PageLive, :about)
    live("/updates", PageLive, :updates)
    live("/updates/:slug", PageLive, :update)
    live("/search", PageLive, :search)
  end

  scope "/api" do
    pipe_through(:api)

    forward("/graphql", Absinthe.Plug, schema: OseWebWeb.Schema)
  end

  scope "/", OseWebWeb do
    get("/health", HealthController, :index)
    get("/feed.xml", SiteMetaController, :feed)
    get("/sitemap.xml", SiteMetaController, :sitemap)
    get("/robots.txt", SiteMetaController, :robots)
  end
end
