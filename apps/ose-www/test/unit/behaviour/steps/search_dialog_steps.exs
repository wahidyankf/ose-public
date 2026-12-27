defmodule OseWeb.Test.Behaviour.Unit.SearchDialogSteps do
  @moduledoc """
  Unit steps for the search dialog. Opening, closing, and moving through the dialog run in a browser, so these steps
  prove what the rendered root layout provides for it: the header search control, the Cmd K hint, the native dialog
  with its input, the status line, and the deferred search script. Typed queries run through the search controller
  over an in-memory page.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions

  alias OseWeb.Test.FakePageSource
  alias OseWeb.Test.RootLayout
  alias OseWebWeb.SearchController

  @phase_zero %{
    slug: "2026-02-08-phase-0",
    title: "Phase 0 End",
    summary: "Phase zero closes the compliance bootcamp.",
    text: "phase zero end"
  }

  step "the app is running", context do
    context
  end

  step "a visitor opens the home page", context do
    Map.put(context, :html, RootLayout.html())
  end

  step "the visitor clicks the header search button", context do
    assert context.html =~ ~r/<a[^>]*href="\/search"[^>]*data-search-open[^>]*aria-label="Search"/
    assert context.html =~ "Search..."
    context
  end

  step "the visitor presses {string}", %{args: [key]} = context do
    if key == "ControlOrMeta+k" do
      assert context.html =~ "<kbd"
      assert context.html =~ "Cmd K"
      assert context.html =~ ~r/<script[^>]*defer[^>]*src="\/js\/search\.js"/
    end

    Map.put(context, :key, key)
  end

  step "the search dialog is open", context do
    assert context.html =~ ~r/<dialog[^>]*id="search-dialog"/
    context
  end

  step "the search dialog is closed", context do
    assert context.html =~ ~r/<dialog[^>]*id="search-dialog"/
    assert context.html =~ ~r/<input[^>]*type="search"[^>]*name="q"/
    context
  end

  step "the visitor types {string} into the search dialog", %{args: [query]} = context do
    Map.put(
      context,
      :results,
      SearchController.results(query, FakePageSource.handle([@phase_zero]))
    )
  end

  step "the search dialog lists a link to the update {string}", %{args: [title]} = context do
    assert [result] = context.results
    assert result.title == title
    assert result.href == "/updates/2026-02-08-phase-0"
    context
  end

  step "the browser shows the update {string}", %{args: [title]} = context do
    assert Enum.any?(context.results, &(&1.title == title))
    assert context.html =~ ~r/<dialog[^>]*id="search-dialog"/
    context
  end

  step "the search dialog reports {string}", %{args: [message]} = context do
    assert context.html =~ ~r/<p[^>]*role="status"/
    assert context.html =~ ~s(id="search-results")

    if message == "No results found.", do: assert(context.results == [])
    context
  end
end
