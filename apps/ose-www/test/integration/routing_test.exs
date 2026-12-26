defmodule OseWebWeb.RoutingIntegrationTest do
  @moduledoc """
  Integration proof for routing through the endpoint: trailing-slash redirects, the canonical link in the rendered layout, and the 404 page inside the layout.
  """

  use ExUnit.Case, async: false

  import Phoenix.ConnTest

  @endpoint OseWebWeb.Endpoint

  # @scenario specs/apps/ose/www/behaviours/backend/routing/routing.feature: A trailing slash on a page URL redirects to the bare URL
  test "a trailing slash on about redirects to the bare url" do
    conn = get(build_conn(), "/about/")

    assert conn.status == 301
    assert Plug.Conn.get_resp_header(conn, "location") == ["/about"]
  end

  # @scenario specs/apps/ose/www/behaviours/backend/routing/routing.feature: A trailing slash on an update URL redirects to the bare URL
  test "a trailing slash on an update url redirects to the bare url" do
    conn = get(build_conn(), "/updates/2026-02-08-phase-0/")

    assert conn.status == 301
    assert Plug.Conn.get_resp_header(conn, "location") == ["/updates/2026-02-08-phase-0"]
  end

  # @scenario specs/apps/ose/www/behaviours/backend/routing/routing.feature: The canonical link names the bare URL of the page
  test "the about page names its bare url as the canonical link" do
    html =
      build_conn()
      |> get("/about")
      |> html_response(200)

    assert html =~ ~s(<link rel="canonical" href="#{OseWeb.SiteMeta.site_url()}/about")
  end

  # @scenario specs/apps/ose/www/behaviours/backend/routing/routing.feature: An unknown page renders the message inside the site layout
  test "an unknown page answers 404 inside the site navigation" do
    conn = get(build_conn(), "/no-such-page")

    assert conn.status == 404
    assert conn.resp_body =~ ~s(<nav aria-label="Main navigation">)
    assert conn.resp_body =~ "Not Found"
  end
end
