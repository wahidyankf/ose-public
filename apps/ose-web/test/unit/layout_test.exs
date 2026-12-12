defmodule OseWebWeb.LayoutTest do
  @moduledoc """
  Unit proof for the site header and footer every page shares. The root layout
  renders in-process from plain assigns.
  """

  use ExUnit.Case, async: true

  alias OseWebWeb.Layouts
  alias Phoenix.HTML.Safe

  defp root_html do
    %{inner_content: "", page_title: "OSE Platform"}
    |> Layouts.root()
    |> Safe.to_iodata()
    |> IO.iodata_to_binary()
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The header links to Updates, About, Documentation, and GitHub
  test "header links to updates, about, documentation, and github" do
    html = root_html()

    assert html =~ ~s(href="/updates")
    assert html =~ ~s(href="/about")
    assert html =~ ~s(href="https://github.com/wahidyankf/ose-public/tree/main/docs")
    assert html =~ ~s(href="https://github.com/wahidyankf/ose-public")
    assert html =~ ">Documentation</a>"
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The footer shows the copyright line and the AyoKoding link
  test "footer shows the copyright line under MIT and the AyoKoding link" do
    html = root_html()

    assert html =~ ~r/© \d{4} Open Sharia Enterprise Platform ·\s*<a[^>]*>MIT<\/a>/
    assert html =~ ~s(href="https://www.ayokoding.com")
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/site-chrome/theme-toggle.feature: The header offers a theme toggle
  test "the header carries a theme toggle button named Toggle theme" do
    html = root_html()

    assert html =~ ~r/<button[^>]*data-theme-toggle[^>]*aria-label="Toggle theme"/
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/site-chrome/theme-toggle.feature: A chosen dark theme persists across reload
  test "the theme script loads synchronously before the stylesheet so the theme applies before first paint" do
    html = root_html()
    [_, script_tag] = Regex.run(~r/(<script[^>]*src="\/js\/theme\.js"[^>]*>)/, html)
    refute script_tag =~ "defer"
    refute script_tag =~ "async"

    assert :binary.match(html, ~s(src="/js/theme.js")) <
             :binary.match(html, ~s(href="/css/site.css"))
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/site-chrome/site-header.feature: Every header link is visible on a phone-width screen
  test "the header nav lists the four section links and the controls sit beside it" do
    html = root_html()
    [_, nav] = Regex.run(~r/<nav aria-label="Main navigation">(.*?)<\/nav>/s, html)

    assert length(Regex.scan(~r/<a /, nav)) == 4
    refute nav =~ "data-search-open"
    refute nav =~ "data-theme-toggle"
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: The header search button opens the search dialog
  test "the header search pill links to the search page and is marked to open the dialog" do
    html = root_html()

    assert html =~ ~r/<a[^>]*href="\/search"[^>]*data-search-open[^>]*aria-label="Search"/
    assert html =~ "Search..."
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: The Cmd K shortcut opens the search dialog
  test "the Cmd K hint is shown and the search script is deferred from the site origin" do
    html = root_html()

    assert html =~ "<kbd"
    assert html =~ "Cmd K"
    assert html =~ ~r/<script[^>]*defer[^>]*src="\/js\/search\.js"/
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: Escape closes the search dialog
  test "the search dialog is a native dialog element with its own input" do
    html = root_html()

    assert html =~ ~r/<dialog[^>]*id="search-dialog"/
    assert html =~ ~r/<input[^>]*type="search"[^>]*name="q"/
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/search/search-dialog.feature: The dialog says when nothing matches
  test "the dialog announces its status and lists results in a list" do
    html = root_html()

    assert html =~ ~r/<p[^>]*role="status"/
    assert html =~ ~s(id="search-results")
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/site-chrome/site-header.feature: The search button and theme toggle stay on screen on a phone-width screen
  test "the search pill and theme toggle sit in the header, beside the nav rather than inside it" do
    html = root_html()
    [_, header] = Regex.run(~r/<header class="site-header">(.*?)<\/header>/s, html)

    assert header =~ ~r/<a[^>]*class="search-pill"/
    assert header =~ ~r/<button[^>]*data-theme-toggle/
  end
end
