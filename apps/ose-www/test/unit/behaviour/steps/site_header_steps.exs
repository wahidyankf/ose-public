defmodule OseWeb.Test.Behaviour.Unit.SiteHeaderSteps do
  @moduledoc """
  Unit steps for the site header. Visibility on a phone-width screen needs a browser; the rendered root layout proves
  the structure the layout gives it: four section links in the navigation, and the search and theme controls beside
  the navigation in the header.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions

  alias OseWeb.Test.RootLayout

  step "the app is running", context do
    context
  end

  step "the visitor's screen is {int} pixels wide", %{args: [width]} = context do
    Map.put(context, :width, width)
  end

  step "a visitor opens the home page", context do
    Map.put(context, :html, RootLayout.html())
  end

  step "every header link is visible within the screen width", context do
    [_, nav] = Regex.run(~r/<nav aria-label="Main navigation">(.*?)<\/nav>/s, context.html)
    assert length(Regex.scan(~r/<a /, nav)) == 4
    refute nav =~ "data-search-open"
    refute nav =~ "data-theme-toggle"
    context
  end

  step "the header search button is visible within the screen width", context do
    assert RootLayout.header(context.html) =~ ~r/<a[^>]*class="search-pill"/
    context
  end

  step "the header theme toggle is visible within the screen width", context do
    assert RootLayout.header(context.html) =~ ~r/<button[^>]*data-theme-toggle/
    context
  end
end
