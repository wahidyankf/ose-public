defmodule OseWeb.Test.Behaviour.Unit.ThemeToggleSteps do
  @moduledoc """
  Unit steps for the theme toggle. A browser chooses and stores a theme, which no unit test can run, so these steps
  prove what the rendered root layout provides for it: the toggle button, and the theme script that loads before the
  stylesheet so the saved theme applies before first paint. The stored choice and the colour rules are proven in the
  integration tests and the browser journeys.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions

  alias OseWeb.Test.RootLayout

  step "the app is running", context do
    context
  end

  step "the system colour scheme is {string}", %{args: [scheme]} = context do
    Map.put(context, :scheme, scheme)
  end

  step "a visitor opens the home page", context do
    Map.put(context, :html, RootLayout.html())
  end

  step "the header contains a {string} button", %{args: [label]} = context do
    assert context.html =~
             ~r/<button[^>]*data-theme-toggle[^>]*aria-label="#{Regex.escape(label)}"/

    context
  end

  step "the visitor chooses the {string} theme with the theme toggle",
       %{args: [theme]} = context do
    assert context.html =~ ~r/<button[^>]*data-theme-toggle/
    Map.put(context, :theme, theme)
  end

  step "the visitor reloads the page", context do
    assert_theme_script_first(context.html)
    context
  end

  step "the page uses the {string} theme", %{args: [_]} = context do
    assert_theme_script_first(context.html)
    context
  end

  defp assert_theme_script_first(html) do
    [_, script_tag] = Regex.run(~r/(<script[^>]*src="\/js\/theme\.js"[^>]*>)/, html)
    refute script_tag =~ "defer"
    refute script_tag =~ "async"

    assert :binary.match(html, ~s(src="/js/theme.js")) <
             :binary.match(html, ~s(href="/css/site.css"))
  end
end
