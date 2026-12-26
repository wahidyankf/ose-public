defmodule OseWeb.LandingIntegrationTest do
  @moduledoc """
  Integration proof for the landing scenarios: the home page through the router,
  rendered with its site layout. No files, no environment, no clock.
  """

  use ExUnit.Case, async: true

  import Phoenix.ConnTest

  @endpoint OseWebWeb.Endpoint

  defp home_html do
    build_conn()
    |> get("/")
    |> html_response(200)
  end

  # @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The landing page is served at / with the site title
  test "landing page serves at / with the site title" do
    html = home_html()

    assert html =~ "<title>OSE Platform</title>"
    assert html =~ "<h1>Open Sharia Enterprise Platform</h1>"
  end

  # @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: Hero shows the title and mission description
  test "hero shows the title and mission through the router" do
    html = home_html()

    assert html =~ "Open Sharia Enterprise Platform"
    assert html =~ "Sharia"
  end

  # @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: Hero links to About and to GitHub
  test "hero links to about and github through the router" do
    html = home_html()

    assert html =~ ~s(href="/about")
    assert html =~ "github.com"
  end

  # @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The hero shows the platform tagline
  test "hero shows the tagline through the router" do
    assert home_html() =~ "Built in the Open · Sharia-Compliant · Enterprise-Ready"
  end

  # @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The hero describes the platform mission in full
  test "hero describes the mission in full through the router" do
    assert home_html() =~
             "Open-source (MIT) platform for Sharia-compliant enterprise solutions. Starting with individual productivity tools, expanding to MSME, then enterprise."
  end

  # @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The landing page explains why the platform is open source
  test "home lists the reasons through the router" do
    html = home_html()

    assert html =~ "<h2>Why Open Source?</h2>"
    assert html =~ "Transparency &amp; Trust"
    assert html =~ "Accessible Code"
    assert html =~ "Converts to MIT"
  end

  # @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The landing page notes that the platform is in pre-alpha development
  test "home notes pre-alpha development through the router" do
    assert home_html() =~ "Currently in pre-alpha development."
  end

  # @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The header links to Updates, About, Documentation, and GitHub
  test "header links through the router" do
    html = home_html()

    assert html =~ ~s(href="/updates")
    assert html =~ ~s(href="https://github.com/wahidyankf/ose-public/tree/main/docs")
  end

  # @scenario specs/apps/ose/www/behaviours/frontend/landing/landing-page.feature: The footer shows the copyright line and the AyoKoding link
  test "footer shows the copyright line and the AyoKoding link through the router" do
    html = home_html()

    assert html =~ ~r/© \d{4} Open Sharia Enterprise Platform ·\s*<a[^>]*>MIT<\/a>/
    assert html =~ ~s(href="https://www.ayokoding.com")
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: The home page meta description describes the platform
  test "home page meta description through the router" do
    assert home_html() =~
             ~s(<meta name="description" content="Open-source platform for Sharia-compliant enterprise solutions. Starting with Indonesian regulations, expanding to ERP, fintech, and global markets.")
  end
end
