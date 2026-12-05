defmodule OseWeb.SearchPageTest do
  @moduledoc """
  Unit proof for the search-page scenarios: the LiveView runs queries through
  an in-memory page source and renders results. In-process only.
  """

  use ExUnit.Case, async: true

  import Phoenix.LiveViewTest, only: [rendered_to_string: 1]

  alias OseWeb.Test.FakePageSource
  alias OseWebWeb.PageLive

  setup do
    {:ok, source: FakePageSource.handle()}
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/search/search-page.feature: The search page returns matching results
  test "search results carry title, slug, and excerpt", %{source: source} do
    results = PageLive.search_results("enterprise", 10, source)

    assert Enum.any?(results, &(&1.slug == "2026-02-06-phase-2"))

    html =
      %{live_action: :search, query: "enterprise", results: results}
      |> PageLive.render()
      |> rendered_to_string()

    assert html =~ "2026-02-06-phase-2"
    assert html =~ "Phase 2 End"
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/search/search-page.feature: The search page shows no results for unknown terms
  test "unknown terms render the empty state", %{source: source} do
    results = PageLive.search_results("nonexistent-term-xyz", 10, source)

    assert results == []

    html =
      %{live_action: :search, query: "nonexistent-term-xyz", results: results}
      |> PageLive.render()
      |> rendered_to_string()

    assert html =~ "No results found."
  end

  test "mount starts with an empty query and no results" do
    socket = %Phoenix.LiveView.Socket{assigns: %{__changed__: %{}, live_action: :search}}

    assert {:ok, mounted} = PageLive.mount(%{}, %{}, socket)
    assert mounted.assigns.query == ""
    assert mounted.assigns.results == []
  end
end
