defmodule OseWeb.GraphqlTest do
  @moduledoc """
  Unit proof for the GraphQL plumbing: the schema fields resolve through the
  facades with injected doubles. Scenario behaviour is bound in the
  facade-level tests; this module keeps the resolver lines covered.
  """

  use ExUnit.Case, async: true

  alias OseWeb.Test.FakePageSource
  alias OseWeb.Test.FakeStore
  alias OseWebWeb.Schema

  @page_doc """
  query($slug: String!) {
    page(slug: $slug) { slug title html headings date summary tags }
  }
  """

  @updates_doc """
  { updates { slug title } }
  """

  @search_doc """
  query($query: String!, $limit: Int) {
    search(query: $query, limit: $limit) { title slug excerpt }
  }
  """

  test "page query resolves a page and null for unknown slugs" do
    context = %{store: FakeStore.handle()}

    assert {:ok, %{data: %{"page" => %{"slug" => "about", "title" => "About OSE Platform"}}}} =
             Absinthe.run(@page_doc, Schema, variables: %{"slug" => "about"}, context: context)

    assert {:ok, %{data: %{"page" => nil}}} =
             Absinthe.run(@page_doc, Schema, variables: %{"slug" => "nope"}, context: context)
  end

  test "updates query resolves published updates newest first" do
    context = %{store: FakeStore.handle(), show_drafts?: false}

    assert {:ok, %{data: %{"updates" => [%{"slug" => first} | _]}}} =
             Absinthe.run(@updates_doc, Schema, context: context)

    assert first == "2026-02-06-phase-2"
  end

  test "search query resolves matches with a default limit" do
    context = %{page_source: FakePageSource.handle()}

    assert {:ok, %{data: %{"search" => [%{"slug" => _} | _]}}} =
             Absinthe.run(@search_doc, Schema, variables: %{"query" => "phase"}, context: context)

    assert {:ok, %{data: %{"search" => []}}} =
             Absinthe.run(@search_doc, Schema,
               variables: %{"query" => "zzz-no-match"},
               context: context
             )
  end
end
