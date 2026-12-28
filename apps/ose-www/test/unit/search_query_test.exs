defmodule OseWeb.SearchQueryTest do
  @moduledoc """
  Unit proof for search rules that no scenario states: undated pages sink last in listings, and a query matches across
  title, summary, and text. Runs through the Search facade over an in-memory page source. The scenarios run through
  ExBdd in behaviour_scenarios_test.exs.
  """

  use ExUnit.Case, async: true

  alias OseWeb.Search
  alias OseWeb.Test.FakePageSource

  test "undated pages sink last in listings" do
    alias OseWeb.Content.Domain.Page
    alias OseWeb.Content.Domain.Policy

    dated = %Page{slug: "d", title: "D", date: ~U[2026-01-01 00:00:00Z], html: "", update: true}
    undated = %Page{slug: "u", title: "U", date: nil, html: "", update: true}

    assert Policy.newest_first([undated, dated]) == [dated, undated]
  end

  test "matches across title, summary, and text" do
    [about | _] = FakePageSource.entries()
    source = FakePageSource.handle([about])

    assert [%{slug: "about"}] = Search.search("mission", 10, source)
    assert [] = Search.search("zzz-no-match", 10, source)
    assert [] = Search.search("", 10, source)
  end
end
