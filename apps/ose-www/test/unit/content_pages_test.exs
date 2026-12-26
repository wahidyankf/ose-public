defmodule OseWeb.ContentPagesTest do
  @moduledoc """
  Unit proof for the content-page scenarios: the LiveView loads the about
  page, the update listing, and the unknown-slug miss through an in-memory
  store. In-process only.
  """

  use ExUnit.Case, async: false

  import Phoenix.LiveViewTest, only: [rendered_to_string: 1]

  alias OseWeb.Test.FakeStore
  alias OseWebWeb.PageLive

  setup do
    previous = Application.get_env(:ose_web, OseWeb.Content)
    Application.put_env(:ose_web, OseWeb.Content, Keyword.merge(previous || [], store: FakeStore))

    on_exit(fn ->
      if previous == nil do
        Application.delete_env(:ose_web, OseWeb.Content)
      else
        Application.put_env(:ose_web, OseWeb.Content, previous)
      end
    end)

    {:ok, store: FakeStore.handle()}
  end

  defp socket_for(action) do
    %Phoenix.LiveView.Socket{assigns: %{__changed__: %{}, live_action: action}}
  end

  # @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: The About page renders at /about with its title and content
  test "about live loads the about page with title and headings", %{store: store} do
    page = PageLive.about_page(store)

    assert page.title == "About OSE Platform"

    html =
      %{live_action: :about, page: page}
      |> PageLive.render()
      |> rendered_to_string()

    assert html =~ "<h1>About OSE Platform</h1>"
    assert html =~ "Mission body."
    refute html =~ "<h2>Mission</h2>"
    refute html =~ "<h2>Principles</h2>"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: The Updates page lists the published updates newest first
  test "updates live lists published updates newest first", %{store: store} do
    updates = PageLive.updates_list(store, false)

    assert Enum.map(updates, & &1.slug) == ["2026-02-06-phase-2", "2026-02-04-phase-1"]

    html =
      %{live_action: :updates, updates: updates}
      |> PageLive.render()
      |> rendered_to_string()

    assert html =~ "Phase 2 End"
    assert html =~ "Phase 1 End"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Opening an unknown update URL returns 404
  test "unknown update slug loads nothing", %{store: store} do
    assert PageLive.update_page("no-such-update", store) == nil
  end

  test "mount assigns the about page from the configured store" do
    assert {:ok, socket} = PageLive.mount(%{}, %{}, socket_for(:about))
    assert socket.assigns.page.title == "About OSE Platform"
  end

  test "mount assigns published updates newest first" do
    assert {:ok, socket} = PageLive.mount(%{}, %{}, socket_for(:updates))

    assert Enum.map(socket.assigns.updates, & &1.slug) == [
             "2026-02-06-phase-2",
             "2026-02-04-phase-1"
           ]
  end

  test "known update slug mounts its post" do
    assert {:ok, socket} =
             PageLive.mount(%{"slug" => "2026-02-06-phase-2"}, %{}, socket_for(:update))

    assert socket.assigns.post.title == "Phase 2 End"

    html =
      %{
        live_action: :update,
        post: socket.assigns.post,
        previous_update: socket.assigns.previous_update,
        next_update: socket.assigns.next_update
      }
      |> PageLive.render()
      |> rendered_to_string()

    assert html =~ "<h1>Phase 2 End</h1>"
  end

  test "unknown update slug mount raises the not-found error" do
    assert_raise OseWebWeb.NotFoundError, fn ->
      PageLive.mount(%{"slug" => "no-such-update"}, %{}, socket_for(:update))
    end
  end
end
