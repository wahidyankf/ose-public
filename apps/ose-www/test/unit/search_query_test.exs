defmodule OseWeb.SearchQueryTest do
  @moduledoc """
  Unit proof for the search scenarios: matching, empty results, and limits
  through the Search facade over an in-memory page source. No files, no
  environment, no clock.
  """

  use ExUnit.Case, async: true

  alias OseWeb.Search
  alias OseWeb.Search.Domain.Query
  alias OseWeb.Test.FakePageSource

  setup do
    {:ok, source: FakePageSource.handle()}
  end

  # @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: Search returns matching results
  test "returns pages matching the query with title, slug, and excerpt", %{source: source} do
    results = Search.search("enterprise", 10, source)

    assert Enum.any?(results, &(&1.slug == "2026-02-06-phase-2"))

    for result <- results do
      assert is_binary(result.title) and result.title != ""
      assert is_binary(result.slug) and result.slug != ""
      assert is_binary(result.excerpt) and result.excerpt != ""
    end
  end

  # @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: Search with no matches returns empty results
  test "returns no results for an unknown term", %{source: source} do
    assert Search.search("nonexistent-term-xyz", 10, source) == []
  end

  test "undated pages sink last in listings" do
    alias OseWeb.Content.Domain.Page
    alias OseWeb.Content.Domain.Policy

    dated = %Page{slug: "d", title: "D", date: ~U[2026-01-01 00:00:00Z], html: "", update: true}
    undated = %Page{slug: "u", title: "U", date: nil, html: "", update: true}

    assert Policy.newest_first([undated, dated]) == [dated, undated]
  end

  # @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: Search results respect the limit parameter
  test "returns at most the requested limit" do
    pages =
      for n <- 1..5 do
        %{slug: "phase-#{n}", title: "Phase #{n}", summary: "phase milestone", text: "phase"}
      end

    source = FakePageSource.handle(pages)

    assert length(Search.search("phase", 2, source)) == 2
    assert length(Query.run(FakePageSource.entries(), "phase")) == 2
  end

  test "matches across title, summary, and text" do
    [about | _] = FakePageSource.entries()
    source = FakePageSource.handle([about])

    assert [%{slug: "about"}] = Search.search("mission", 10, source)
    assert [] = Search.search("zzz-no-match", 10, source)
    assert [] = Search.search("", 10, source)
  end
end
