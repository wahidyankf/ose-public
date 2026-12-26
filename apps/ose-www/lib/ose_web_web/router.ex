defmodule OseWebWeb.Router do
  use Phoenix.Router, helpers: false

  import Phoenix.LiveView.Router

  # The GraphQL endpoint is compiled in only where the build enables it; the
  # production release turns it off (config/prod.exs), so it has no route there.
  @graphql_enabled Application.compile_env(:ose_web, :graphql_enabled, true)

  @doc "True when this build serves the GraphQL endpoint."
  @spec graphql_enabled?() :: boolean()
  def graphql_enabled?, do: @graphql_enabled

  # The endpoint's OseWebWeb.SecurityHeaders plug sets this set on every response. Sobelow reads only this
  # file, so the browser pipeline repeats the set as a literal map. The unit test "the browser pipeline
  # carries the same header set as the endpoint plug" fails if the two differ. Phoenix's defaults also add
  # x-permitted-cross-domain-policies: none, which the set does not carry.
  @browser_security_headers %{
    "content-security-policy" =>
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'",
    "referrer-policy" => "strict-origin-when-cross-origin",
    "strict-transport-security" => "max-age=63072000",
    "x-content-type-options" => "nosniff",
    "x-frame-options" => "SAMEORIGIN",
    "x-xss-protection" => "1; mode=block"
  }

  @doc "The header map the browser pipeline passes to put_secure_browser_headers."
  @spec browser_security_headers() :: %{String.t() => String.t()}
  def browser_security_headers, do: @browser_security_headers

  pipeline :browser do
    plug(:accepts, ["html"])
    plug(:fetch_session)
    plug(:fetch_live_flash)
    plug(:put_root_layout, html: {OseWebWeb.Layouts, :root})
    plug(:put_canonical)
    plug(:protect_from_forgery)
    plug(:put_secure_browser_headers, @browser_security_headers)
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
