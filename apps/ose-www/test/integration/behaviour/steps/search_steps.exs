defmodule OseWeb.Test.Behaviour.Integration.SearchSteps do
  @moduledoc """
  Integration steps for the search feature: the search facade over the file-backed content store, and the JSON search
  endpoint through the router. Each scenario that searches points the search at the fixture content directory.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.ConnTest

  alias OseWeb.Search
  alias OseWeb.Test.Behaviour.Checks
  alias OseWeb.Test.DiskContent

  @endpoint OseWebWeb.Endpoint

  step "the search index contains pages about {string} and {string}", context do
    DiskContent.install_search()
    context
  end

  step "the search index contains 5 pages matching {string}", context do
    DiskContent.install_search()
    context
  end

  step "a search query {string} is executed", %{args: [query]} = context do
    Map.put(context, :results, Search.search(query))
  end

  step "a search query {string} is executed with limit {int}",
       %{args: [query, limit]} = context do
    Map.put(context, :results, Search.search(query, limit))
  end

  step "at most {int} results are returned", %{args: [count]} = context do
    assert length(context.results) == count
    context
  end

  step "the search endpoint index contains pages about {string} and {string}",
       %{args: [first, second]} = context do
    DiskContent.install_search()

    # The index must answer the REST search for both terms before the scenario queries it.
    for term <- [first, second] do
      assert json_response(get(build_conn(), "/api/search?q=" <> term), 200) != []
    end

    context
  end

  step "the search endpoint is queried for {string}", %{args: [query]} = context do
    raw = json_response(get(build_conn(), "/api/search?q=" <> query), 200)

    results =
      for item <- raw,
          do: %{
            title: item["title"],
            slug: item["slug"],
            excerpt: item["excerpt"],
            href: item["href"]
          }

    context
    |> Map.put(:raw, raw)
    |> Map.put(:results, results)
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
    for result <- context.raw do
      keys =
        result
        |> Map.keys()
        |> Enum.sort()

      assert keys == ["excerpt", "href", "slug", "title"]
      assert String.starts_with?(result["href"], "/")
    end

    context
  end

  step "the results are empty", context do
    assert context.results == []
    context
  end
end
