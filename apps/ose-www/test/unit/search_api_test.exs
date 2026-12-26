defmodule OseWebWeb.SearchApiTest do
  @moduledoc """
  Unit proof for the JSON search endpoint the header search dialog uses: the
  matches carry a title, slug, excerpt, and the page href, a blank query answers
  nothing, and at most ten results come back. Runs over an in-memory page source.
  """

  use ExUnit.Case, async: true

  import Plug.Test

  alias OseWeb.Test.FakePageSource
  alias OseWebWeb.SearchController

  # @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: The search endpoint returns a title, slug, excerpt, and href for each match
  test "matches carry the title, slug, excerpt, and the page href" do
    results = SearchController.results("enterprise", FakePageSource.handle())

    assert %{slug: "2026-02-06-phase-2"} =
             first = Enum.find(results, &(&1.slug == "2026-02-06-phase-2"))

    assert first.href == "/updates/2026-02-06-phase-2"

    keys =
      first
      |> Map.keys()
      |> Enum.sort()

    assert keys == [:excerpt, :href, :slug, :title]
    assert first.title == "Phase 2 End"
  end

  test "the about page links to /about rather than an updates path" do
    [about] = SearchController.results("mission", FakePageSource.handle())

    assert about.href == "/about"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: The search endpoint answers an empty list for a blank query
  test "a blank query answers an empty list" do
    assert SearchController.results("", FakePageSource.handle()) == []
    assert SearchController.results("   ", FakePageSource.handle()) == []
  end

  test "results are capped at ten" do
    pages =
      for number <- 1..12,
          do: %{title: "Phase #{number}", slug: "p-#{number}", summary: nil, text: "phase"}

    assert length(SearchController.results("phase", FakePageSource.handle(pages))) == 10
  end

  test "call/2 answers the JSON body for the q parameter and an empty list without one" do
    request = conn(:get, "/api/search", %{"q" => ""})
    conn = SearchController.call(request, :index)

    assert conn.status == 200
    assert Plug.Conn.get_resp_header(conn, "content-type") == ["application/json; charset=utf-8"]
    assert conn.resp_body == "[]"

    missing_request = conn(:get, "/api/search", %{})
    missing = SearchController.call(missing_request, :index)
    assert missing.resp_body == "[]"

    list_request = conn(:get, "/api/search", %{"q" => ["a"]})
    list_valued = SearchController.call(list_request, :index)
    assert list_valued.resp_body == "[]"
  end

  # @scenario specs/apps/ose/www/behaviours/frontend/search/search-dialog.feature: Typing in the dialog lists matching pages as links
  test "a typed query returns each matching page as a link to its path" do
    [result] = SearchController.results("phase 2 end", FakePageSource.handle())

    assert result.title == "Phase 2 End"
    assert result.href == "/updates/2026-02-06-phase-2"
  end
end
