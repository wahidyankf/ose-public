defmodule OseWeb.ContentRetrievalTest do
  @moduledoc """
  Unit proof for the content-retrieval scenarios: page lookup, update
  listings, and draft gating through the Content facade over an in-memory
  store. No files, no environment, no clock.
  """

  use ExUnit.Case, async: true

  alias OseWeb.Content
  alias OseWeb.Test.FakeStore

  setup do
    {:ok, store: FakeStore.handle()}
  end

  # @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Retrieve a page by slug
  test "retrieves the about page with title, html, and headings", %{store: store} do
    page = Content.get_page("about", store)

    assert page.slug == "about"
    assert page.title == "About OSE Platform"
    assert page.html =~ "<h1>About OSE Platform</h1>"
    assert page.headings == ["Mission", "Principles"]
  end

  # @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Updates are listed newest first
  test "lists updates sorted by date descending", %{store: store} do
    slugs =
      store
      |> Content.list_updates(false)
      |> Enum.map(& &1.slug)

    assert slugs == ["2026-02-06-phase-2", "2026-02-04-phase-1"]
  end

  # @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Each update shows title, date, summary, and tags
  test "each update carries title, date, summary, and tags", %{store: store} do
    for update <- Content.list_updates(store, false) do
      assert is_binary(update.title) and update.title != ""
      assert %DateTime{} = update.date
      assert is_binary(update.summary) and update.summary != ""
      assert [_ | _] = update.tags
    end
  end

  # @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Draft pages are excluded from listings
  test "excludes draft pages unless shown", %{store: store} do
    slugs =
      store
      |> Content.list_updates(false)
      |> Enum.map(& &1.slug)

    refute "2026-02-09-draft" in slugs
  end

  # @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Non-existent slug returns null
  test "returns nil for an unknown slug", %{store: store} do
    assert Content.get_page("nonexistent", store) == nil
  end

  # @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Setting OSE_WEB_SHOW_DRAFTS to true includes draft pages in listings
  test "includes draft pages when shown", %{store: store} do
    slugs =
      store
      |> Content.list_updates(true)
      |> Enum.map(& &1.slug)

    assert "2026-02-09-draft" in slugs
  end
end
