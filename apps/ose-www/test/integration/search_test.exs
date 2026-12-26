defmodule OseWeb.SearchIntegrationTest do
  @moduledoc """
  Integration proof for the search scenarios: the Search facade over the
  file-backed Content store, and the search LiveView through the router.
  Isolated local files and environment state only.
  """

  use ExUnit.Case, async: false

  import Phoenix.ConnTest
  import Phoenix.LiveViewTest

  alias OseWeb.Content.Adapters.FileStore
  alias OseWeb.Search
  alias OseWeb.Test.ContentDir

  @endpoint OseWebWeb.Endpoint

  setup do
    dir = ContentDir.write()
    System.delete_env("OSE_WEB_CONTENT_DIR")
    System.delete_env("OSE_WEB_SHOW_DRAFTS")
    previous_content = Application.get_env(:ose_web, OseWeb.Content)
    previous_search = Application.get_env(:ose_web, OseWeb.Search)
    previous_dir = Application.get_env(:ose_web, :content_dir)

    Application.put_env(
      :ose_web,
      OseWeb.Content,
      Keyword.merge(previous_content || [], store: FileStore)
    )

    Application.put_env(:ose_web, OseWeb.Search,
      page_source: OseWeb.Search.Adapters.ContentSource
    )

    Application.put_env(:ose_web, :content_dir, dir)

    on_exit(fn ->
      ContentDir.remove(dir)
      System.delete_env("OSE_WEB_CONTENT_DIR")
      System.delete_env("OSE_WEB_SHOW_DRAFTS")

      if previous_content == nil,
        do: Application.delete_env(:ose_web, OseWeb.Content),
        else: Application.put_env(:ose_web, OseWeb.Content, previous_content)

      if previous_search == nil,
        do: Application.delete_env(:ose_web, OseWeb.Search),
        else: Application.put_env(:ose_web, OseWeb.Search, previous_search)

      if previous_dir == nil,
        do: Application.delete_env(:ose_web, :content_dir),
        else: Application.put_env(:ose_web, :content_dir, previous_dir)
    end)

    :ok
  end

  # @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: Search returns matching results
  test "returns disk pages matching the query with title, slug, and excerpt" do
    results = Search.search("enterprise")

    assert Enum.any?(results, &(&1.slug == "2026-02-06-phase-2"))

    for result <- results do
      assert is_binary(result.title) and result.title != ""
      assert is_binary(result.slug) and result.slug != ""
      assert is_binary(result.excerpt) and result.excerpt != ""
    end
  end

  # @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: Search with no matches returns empty results
  test "returns no results for an unknown term on disk" do
    assert Search.search("nonexistent-term-xyz") == []
  end

  # @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: Search results respect the limit parameter
  test "respects the limit over disk pages" do
    assert length(Search.search("phase", 2)) == 2
  end

  # @scenario specs/apps/ose/www/behaviours/frontend/search/search-page.feature: The search page returns matching results
  test "search page renders matching results" do
    {:ok, _, html} = live(build_conn(), "/search?q=enterprise")

    assert html =~ "2026-02-06-phase-2"
    assert html =~ "Phase 2 End"
  end

  # @scenario specs/apps/ose/www/behaviours/frontend/search/search-page.feature: The search page shows no results for unknown terms
  test "search page renders the empty state for unknown terms" do
    {:ok, _, html} = live(build_conn(), "/search?q=nonexistent-term-xyz")

    assert html =~ "No results found."
  end

  # @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: The search endpoint returns a title, slug, excerpt, and href for each match
  test "the search endpoint answers JSON matches with an href for each" do
    conn = get(build_conn(), "/api/search?q=enterprise")

    assert [_ | _] = results = json_response(conn, 200)

    for result <- results do
      keys =
        result
        |> Map.keys()
        |> Enum.sort()

      assert keys == ["excerpt", "href", "slug", "title"]
      assert String.starts_with?(result["href"], "/")
    end
  end

  # @scenario specs/apps/ose/www/behaviours/backend/search/search.feature: The search endpoint answers an empty list for a blank query
  test "the search endpoint answers an empty list for a blank query" do
    assert json_response(get(build_conn(), "/api/search?q="), 200) == []
  end
end
