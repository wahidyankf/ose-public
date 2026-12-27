defmodule OseWeb.Test.Behaviour.Unit.SearchPageSteps do
  @moduledoc """
  Unit steps for the search page: the LiveView's search results and rendered page over an in-memory page source.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.LiveViewTest, only: [rendered_to_string: 1]

  alias OseWeb.Test.Behaviour.Checks
  alias OseWeb.Test.FakePageSource
  alias OseWebWeb.PageLive

  step "the app is running", context do
    context
  end

  step "the search index contains pages about {string} and {string}", context do
    Map.put(context, :source, FakePageSource.handle())
  end

  step "a visitor searches for {string}", %{args: [query]} = context do
    results = PageLive.search_results(query, 10, context.source)

    html =
      %{live_action: :search, query: query, results: results}
      |> PageLive.render()
      |> rendered_to_string()

    context
    |> Map.put(:results, results)
    |> Map.put(:html, html)
  end

  step "the results contain pages matching {string}", %{args: [_]} = context do
    assert Enum.any?(context.results, &(&1.slug == "2026-02-06-phase-2"))
    assert context.html =~ "2026-02-06-phase-2"
    assert context.html =~ "Phase 2 End"
    context
  end

  step "each result contains a title, slug, and excerpt", context do
    Checks.assert_result_fields(context.results)
    context
  end

  step "the results are empty", context do
    assert context.results == []
    assert context.html =~ "No results found."
    context
  end
end
