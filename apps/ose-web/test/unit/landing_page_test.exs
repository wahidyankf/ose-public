defmodule OseWeb.LandingPageTest do
  @moduledoc """
  Unit proof for the landing scenarios: title, hero, the reasons list, the
  pre-alpha note, and the links render from the LiveView's static data. In-process only.
  """

  use ExUnit.Case, async: true

  import Phoenix.LiveViewTest, only: [rendered_to_string: 1]

  alias OseWebWeb.PageLive

  defp home_html do
    %{live_action: :home}
    |> Map.merge(PageLive.home_data())
    |> PageLive.render()
    |> rendered_to_string()
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The landing page is served at / with the site title
  test "landing page is titled OSE Platform and its hero names the platform" do
    assert PageLive.meta(:home, nil).title == "OSE Platform"
    assert PageLive.home_data().title == "Open Sharia Enterprise Platform"
    assert home_html() =~ "<h1>Open Sharia Enterprise Platform</h1>"
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: Hero shows the title and mission description
  test "hero shows the title and mission" do
    data = PageLive.home_data()

    assert data.mission =~ "Sharia"
    assert home_html() =~ "Open Sharia Enterprise Platform"
    assert home_html() =~ data.mission
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: Hero links to About and to GitHub
  test "hero links to about and github" do
    html = home_html()

    assert html =~ ~s(href="/about")
    assert html =~ "Learn More →"
    assert html =~ "GitHub →"
    assert html =~ "github.com"
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The hero shows the platform tagline
  test "hero shows the tagline" do
    assert home_html() =~
             "<strong>Built in the Open · Sharia-Compliant · Enterprise-Ready</strong>"
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The hero describes the platform mission in full
  test "hero describes the mission in full" do
    assert home_html() =~
             "Open-source (MIT) platform for Sharia-compliant enterprise solutions. Starting with individual productivity tools, expanding to MSME, then enterprise."
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The landing page explains why the platform is open source
  test "home lists the three reasons under the why-open-source heading" do
    html = home_html()

    assert html =~ "<h2>Why Open Source?</h2>"
    assert html =~ "<strong>Transparency &amp; Trust</strong>"
    assert html =~ "<strong>Accessible Code</strong>"
    assert html =~ "<strong>Converts to MIT</strong>"
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The landing page notes that the platform is in pre-alpha development
  test "home notes pre-alpha development" do
    assert home_html() =~ "<p>Currently in pre-alpha development.</p>"
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The landing page offers GitHub and RSS feed icon links with accessible names
  test "the GitHub and RSS icon links are labelled and carry an inline icon" do
    html = home_html()

    assert html =~ ~s(<a href="https://github.com/wahidyankf/ose-public" aria-label="GitHub")
    assert html =~ ~s(<a href="/feed.xml" aria-label="RSS feed")
    assert html =~ "<svg"
  end
end
