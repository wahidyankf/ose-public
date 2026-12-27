defmodule OseWeb.AboutPageIntegrationTest do
  @moduledoc """
  Integration proof for the About page over HTTP: the Principles heading appears once with its anchor id, and the page
  holds no typographic apostrophe. The About scenarios run through ExBdd in behaviour_scenarios_test.exs; these checks
  cover what their steps do not.
  """

  use ExUnit.Case, async: false

  import Phoenix.ConnTest
  import Phoenix.LiveViewTest

  alias OseWeb.Test.DiskContent

  @endpoint OseWebWeb.Endpoint

  setup do
    DiskContent.install()
    :ok
  end

  test "the about page shows the Principles heading once, with its anchor id" do
    {:ok, _, html} = live(build_conn(), "/about")

    assert length(Regex.scan(~r/<h2 id="principles">Principles<\/h2>/, html)) == 1
  end

  test "the about page has no typographic apostrophe" do
    {:ok, _, html} = live(build_conn(), "/about")

    assert html =~ "What&#39;s Next"
    refute html =~ "’"
  end
end
