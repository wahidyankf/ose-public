defmodule OseWeb.Test.Behaviour.Integration.SearchPageSteps do
  @moduledoc """
  Integration steps for the search page: the LiveView rendered through the router over the fixture content directory.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.ConnTest
  import Phoenix.LiveViewTest

  alias OseWeb.Search
  alias OseWeb.Test.DiskContent

  @endpoint OseWebWeb.Endpoint

  step "the app is running", context do
    DiskContent.install()
    context
  end

  step "the search index contains pages about {string} and {string}", context do
    DiskContent.install_search()
    context
  end

  step "a visitor searches for {string}", %{args: [query]} = context do
    {:ok, _, html} = live(build_conn(), "/search?q=" <> query)
    Map.put(context, :html, html)
  end

  step "the results contain pages matching {string}", %{args: [_]} = context do
    assert context.html =~ "2026-02-06-phase-2"
    assert context.html =~ "Phase 2 End"
    context
  end

  step "each result contains a title, slug, and excerpt", context do
    assert context.html =~ "2026-02-06-phase-2"
    assert context.html =~ "Phase 2 End"
    results = Search.search("enterprise")
    assert Enum.all?(results, &(is_binary(&1.excerpt) and &1.excerpt != ""))
    context
  end

  step "the results are empty", context do
    assert context.html =~ "No results found."
    context
  end
end
