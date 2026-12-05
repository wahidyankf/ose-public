defmodule OseWeb.LandingIntegrationTest do
  @moduledoc """
  Integration proof for the landing scenarios: the home LiveView through the
  router. No files, no environment, no clock.
  """

  use ExUnit.Case, async: true

  import Phoenix.ConnTest
  import Phoenix.LiveViewTest

  @endpoint OseWebWeb.Endpoint

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The landing page is served at / with the site title
  test "landing page serves at / with the site title" do
    {:ok, _view, html} = live(build_conn(), "/")

    assert html =~ "<h1>OSE Platform</h1>"
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: Hero shows the title and mission description
  test "hero shows the title and mission through the router" do
    {:ok, _view, html} = live(build_conn(), "/")

    assert html =~ "Open Sharia Enterprise Platform"
    assert html =~ "Sharia"
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: Hero links to About and to GitHub
  test "hero links to about and github through the router" do
    {:ok, _view, html} = live(build_conn(), "/")

    assert html =~ ~s(href="/about")
    assert html =~ "github.com"
  end
end
