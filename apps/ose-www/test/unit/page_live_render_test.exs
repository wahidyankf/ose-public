defmodule OseWebWeb.PageLiveRenderTest do
  @moduledoc """
  Unit proof for the About page's empty state: a page that has no content says so. The About page's heading scenario
  runs through ExBdd in behaviour_scenarios_test.exs.
  """

  use ExUnit.Case, async: true

  alias OseWebWeb.PageLive
  alias Phoenix.HTML.Safe

  test "the about page without content says so" do
    html =
      %{live_action: :about, page: nil}
      |> PageLive.render()
      |> Safe.to_iodata()
      |> IO.iodata_to_binary()

    assert html =~ "Missing content."
  end
end
