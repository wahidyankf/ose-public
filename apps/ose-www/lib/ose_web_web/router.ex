defmodule OseWebWeb.Router do
  use Phoenix.Router, helpers: false

  import Phoenix.LiveView.Router

  # The GraphQL endpoint is compiled in only where the build enables it; the
  # production release turns it off (config/prod.exs), so it has no route there.
  @graphql_enabled Application.compile_env(:ose_web, :graphql_enabled, true)

  @doc "True when this build serves the GraphQL endpoint."
  @spec graphql_enabled?() :: boolean()
  def graphql_enabled?, do: @graphql_enabled

  # The security headers come from OseWebWeb.SecurityHeaders in the endpoint, which sets the full set on
  # every response, including assets and error pages that skip this pipeline. A second header set here
  # would drift from it, so sobelow's pipeline rule is a deliberate design contradiction. See the waiver
  # register, docs/reference/security-waivers.md.
  # sobelow_skip ["Config.Headers"]
  pipeline :browser do
    plug(:accepts, ["html"])
    plug(:fetch_session)
    plug(:fetch_live_flash)
    plug(:put_root_layout, html: {OseWebWeb.Layouts, :root})
    plug(:put_canonical)
    plug(:protect_from_forgery)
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

  if @graphql_enabled do
    scope "/api" do
      pipe_through(:api)

      forward("/graphql", Absinthe.Plug, schema: OseWebWeb.Schema)
    end
  end

  scope "/api", OseWebWeb do
    pipe_through(:api)

    get("/search", SearchController, :index)
  end

  scope "/", OseWebWeb do
    get("/health", HealthController, :index)
    get("/readyz", HealthController, :ready)
    get("/feed.xml", SiteMetaController, :feed)
    get("/sitemap.xml", SiteMetaController, :sitemap)
    get("/robots.txt", SiteMetaController, :robots)
  end

  defp put_canonical(conn, _), do: Plug.Conn.assign(conn, :canonical_path, conn.request_path)
end
