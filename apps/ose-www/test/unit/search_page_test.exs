defmodule OseWeb.SearchPageTest do
  @moduledoc """
  Unit proof for the search page's rule that no scenario states: a mounted page starts with an empty query and no
  results. The search-page scenarios run through ExBdd in behaviour_scenarios_test.exs.
  """

  use ExUnit.Case, async: true

  alias OseWebWeb.PageLive

  test "mount starts with an empty query and no results" do
    socket = %Phoenix.LiveView.Socket{assigns: %{__changed__: %{}, live_action: :search}}

    assert {:ok, mounted} = PageLive.mount(%{}, %{}, socket)
    assert mounted.assigns.query == ""
    assert mounted.assigns.results == []
  end
end
