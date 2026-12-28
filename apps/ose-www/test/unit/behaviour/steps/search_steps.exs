defmodule OseWeb.Test.Behaviour.Unit.SearchSteps do
  @moduledoc """
  Unit steps for the search feature, in process: the search facade and the JSON search controller over an in-memory
  page source.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions

  alias OseWeb.Search
  alias OseWeb.Search.Domain.Query
  alias OseWeb.Test.Behaviour.Checks
  alias OseWeb.Test.FakePageSource
  alias OseWebWeb.SearchController

  step "the search index contains pages about {string} and {string}", context do
    Map.put(context, :source, FakePageSource.handle())
  end

  step "the search index contains 5 pages matching {string}", context do
    pages =
      for n <- 1..5,
          do: %{
            slug: "phase-#{n}",
            title: "Phase #{n}",
            summary: "phase milestone",
            text: "phase"
          }

    Map.put(context, :source, FakePageSource.handle(pages))
  end

  step "a search query {string} is executed", %{args: [query]} = context do
    Map.put(context, :results, Search.search(query, 10, context.source))
  end

  step "a search query {string} is executed with limit {int}",
       %{args: [query, limit]} = context do
    Map.put(context, :results, Search.search(query, limit, context.source))
  end

  step "at most {int} results are returned", %{args: [count]} = context do
    assert length(context.results) == count
    # The same query over every entry of the source gives the same bound.
    assert length(Query.run(FakePageSource.entries(), "phase")) == count
    context
  end

  step "the search endpoint index contains pages about {string} and {string}",
       %{args: [first, second]} = context do
    source = FakePageSource.handle()

    # The index must answer the REST search for both terms before the scenario queries it.
    for term <- [first, second], do: assert(SearchController.results(term, source) != [])

    Map.put(context, :source, source)
  end

  step "the search endpoint is queried for {string}", %{args: [query]} = context do
    # A scenario with no index step searches the default in-memory pages.
    source = Map.get_lazy(context, :source, &FakePageSource.handle/0)

    # A blank query answers nothing, whether it is empty or only spaces.
    for blank <- ["", "   "], do: assert(SearchController.results(blank, source) == [])
    Map.put(context, :results, SearchController.results(query, source))
  end

  step "the results contain pages matching {string}", %{args: [_]} = context do
    assert Enum.any?(context.results, &(&1.slug == "2026-02-06-phase-2"))
    context
  end

  step "each result contains a title, slug, and excerpt", context do
    Checks.assert_result_fields(context.results)
    context
  end

  step "each result contains a title, slug, excerpt, and href", context do
    first = Enum.find(context.results, &(&1.slug == "2026-02-06-phase-2"))
    assert first.href == "/updates/2026-02-06-phase-2"
    assert first.title == "Phase 2 End"

    keys =
      first
      |> Map.keys()
      |> Enum.sort()

    assert keys == [:excerpt, :href, :slug, :title]
    context
  end

  step "the results are empty", context do
    assert context.results == []
    context
  end
end
