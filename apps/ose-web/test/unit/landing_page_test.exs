defmodule OseWeb.LandingPageTest do
  @moduledoc """
  Unit proof for the landing scenarios: title, hero, and key links render
  from the LiveView's static data. In-process only.
  """

  use ExUnit.Case, async: true

  import Phoenix.LiveViewTest, only: [rendered_to_string: 1]

  alias OseWebWeb.PageLive

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The landing page is served at / with the site title
  test "landing data carries the site title" do
    assert PageLive.home_data().title == "Open Sharia Enterprise Platform"

    html =
      %{live_action: :home}
      |> Map.merge(PageLive.home_data())
      |> PageLive.render()
      |> rendered_to_string()

    assert html =~ "<h1>OSE Platform</h1>"
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: Hero shows the title and mission description
  test "hero shows the title and mission" do
    data = PageLive.home_data()

    assert data.mission =~ "Sharia"

    html =
      %{live_action: :home}
      |> Map.merge(data)
      |> PageLive.render()
      |> rendered_to_string()

    assert html =~ "Open Sharia Enterprise Platform"
    assert html =~ data.mission
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: Hero links to About and to GitHub
  test "hero links to about and github" do
    html =
      %{live_action: :home}
      |> Map.merge(PageLive.home_data())
      |> PageLive.render()
      |> rendered_to_string()

    assert html =~ ~s(href="/about")
    assert html =~ "github.com"
  end
end
