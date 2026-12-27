defmodule OseWebWeb.SearchApiTest do
  @moduledoc """
  Unit proof for the JSON search endpoint's rules that no scenario states: the about page links to its own path, a
  result list is capped at ten, and the endpoint answers an empty list for a missing or list-valued query. Runs over an
  in-memory page source. The scenarios run through ExBdd in behaviour_scenarios_test.exs.
  """

  use ExUnit.Case, async: true

  import Plug.Test

  alias OseWeb.Test.FakePageSource
  alias OseWebWeb.SearchController

  test "the about page links to /about rather than an updates path" do
    [about] = SearchController.results("mission", FakePageSource.handle())

    assert about.href == "/about"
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

  test "a typed query returns exactly the matching page as a link to its path" do
    [result] = SearchController.results("phase 2 end", FakePageSource.handle())

    assert result.title == "Phase 2 End"
    assert result.href == "/updates/2026-02-06-phase-2"
  end
end
