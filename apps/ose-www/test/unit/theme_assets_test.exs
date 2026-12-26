defmodule OseWebWeb.ThemeAssetsTest do
  @moduledoc """
  Unit proof for the static theme and search-dialog assets: the same-origin
  theme script keeps the choice under the old site's key and values, and the
  stylesheet answers the system colour scheme unless a choice is saved. The
  behaviour itself is proven live in the Playwright journeys.
  """

  use ExUnit.Case, async: true

  defp static_file(name), do: Path.join([:code.priv_dir(:ose_web), "static", name])

  # @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/theme-toggle.feature: A chosen dark theme persists across reload
  test "the theme script keeps the choice under the theme key with light, dark, and system values" do
    script =
      "js/theme.js"
      |> static_file()
      |> File.read!()

    assert script =~ ~s("theme")
    assert script =~ "localStorage"
    assert script =~ "data-theme"
    assert script =~ ~s("light")
    assert script =~ ~s("dark")
    assert script =~ ~s("system")
    refute script =~ "innerHTML"
    refute script =~ "eval("
  end

  # @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/theme-toggle.feature: A chosen light theme overrides a dark system colour scheme and persists across reload
  # @scenario specs/apps/ose/www/behaviours/frontend/site-chrome/theme-toggle.feature: A visitor without a saved choice follows the system colour scheme
  test "the stylesheet follows prefers-color-scheme unless a light choice is saved" do
    css =
      "css/site.css"
      |> static_file()
      |> File.read!()

    assert css =~ "@media (prefers-color-scheme: dark)"
    assert css =~ ":root:not([data-theme=\"light\"])"
    assert css =~ ":root[data-theme=\"dark\"]"
    refute css =~ ~r/@import\s+url\(/
  end

  # @scenario specs/apps/ose/www/behaviours/frontend/search/search-dialog.feature: Arrow keys move through the results and Enter opens the chosen page
  test "the search script moves between results with the arrow keys and opens the first on Enter" do
    script =
      "js/search.js"
      |> static_file()
      |> File.read!()

    assert script =~ ~s(event.key === "ArrowDown")
    assert script =~ ~s(event.key === "ArrowUp")
    assert script =~ ~s(event.key === "Enter")
    assert script =~ "globalThis.location.assign(first.href)"
  end
end
