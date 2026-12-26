defmodule OseWeb.DefaultsTest do
  @moduledoc """
  Proof for the default wiring every layer runs on: facades with no explicit
  store, LiveView mounts, controllers, GraphQL resolvers with an empty
  context, and the production adapters over the in-memory Content double. No
  files are read (the Content adapter is reconfigured to the fake); no
  environment is depended on (the draft flag variable is cleared).
  """

  use ExUnit.Case, async: false

  import Phoenix.LiveViewTest, only: [rendered_to_string: 1]
  import Plug.Test

  alias OseWeb.Content
  alias OseWeb.Search
  alias OseWeb.SiteMeta
  alias OseWeb.Test.FakeStore
  alias OseWebWeb.PageLive

  defp socket_for(action) do
    %Phoenix.LiveView.Socket{assigns: %{__changed__: %{}, live_action: action}}
  end

  setup do
    System.delete_env("OSE_WEB_CONTENT_DIR")
    System.delete_env("OSE_WEB_SHOW_DRAFTS")

    previous = %{
      content: Application.get_env(:ose_web, OseWeb.Content),
      search: Application.get_env(:ose_web, OseWeb.Search),
      meta: Application.get_env(:ose_web, OseWeb.SiteMeta)
    }

    Application.put_env(
      :ose_web,
      OseWeb.Content,
      Keyword.merge(previous.content || [], store: FakeStore)
    )

    Application.put_env(:ose_web, OseWeb.Search, page_source: Search.Adapters.ContentSource)
    Application.put_env(:ose_web, OseWeb.SiteMeta, page_source: SiteMeta.Adapters.ContentSource)

    on_exit(fn ->
      System.delete_env("OSE_WEB_CONTENT_DIR")
      System.delete_env("OSE_WEB_SHOW_DRAFTS")

      for {key, value} <- [
            {OseWeb.Content, previous.content},
            {OseWeb.Search, previous.search},
            {OseWeb.SiteMeta, previous.meta}
          ] do
        if value == nil,
          do: Application.delete_env(:ose_web, key),
          else: Application.put_env(:ose_web, key, value)
      end
    end)

    :ok
  end

  test "content facade defaults read through the configured store" do
    assert Content.adapter() == FakeStore
    assert %{adapter: FakeStore} = Content.store()
    assert Content.get_page("about").title == "About OSE Platform"

    assert Enum.map(Content.list_updates(), & &1.slug) == [
             "2026-02-06-phase-2",
             "2026-02-04-phase-1"
           ]

    assert Enum.any?(Content.searchable_pages(), &(&1.slug == "about"))
    assert Content.show_drafts?() == false
  end

  test "search defaults run through the content-backed source" do
    assert Search.adapter() == Search.Adapters.ContentSource
    assert [%{slug: "about"}, %{slug: "2026-02-06-phase-2"}] = Search.search("enterprise")
  end

  test "site meta defaults render through the content-backed source" do
    assert SiteMeta.adapter() == SiteMeta.Adapters.ContentSource
    assert SiteMeta.feed_xml() =~ "Phase 2 End"
    assert SiteMeta.sitemap_xml() =~ "/updates/2026-02-06-phase-2"
    assert SiteMeta.site_url() =~ ~r/^https?:\/\//
  end

  test "site meta controller serves feed, sitemap, and robots" do
    alias OseWebWeb.SiteMetaController

    feed_request = conn(:get, "/feed.xml")

    assert %{status: 200, resp_body: feed} =
             SiteMetaController.call(feed_request, SiteMetaController.init(:feed))

    assert feed =~ "Phase 2 End"

    sitemap_request = conn(:get, "/sitemap.xml")

    assert %{status: 200, resp_body: sitemap} =
             SiteMetaController.call(sitemap_request, SiteMetaController.init(:sitemap))

    assert sitemap =~ "/about"

    robots_request = conn(:get, "/robots.txt")

    assert %{status: 200, resp_body: robots} =
             SiteMetaController.call(robots_request, SiteMetaController.init(:robots))

    assert robots =~ "User-agent: *"
  end

  test "health controller init passes the action through" do
    assert OseWebWeb.HealthController.init(:index) == :index
  end

  test "home mount assigns the static data" do
    assert {:ok, socket} = PageLive.mount(%{}, %{}, socket_for(:home))
    assert socket.assigns.title == "Open Sharia Enterprise Platform"
  end

  test "updates mount assigns published updates" do
    assert {:ok, socket} = PageLive.mount(%{}, %{}, socket_for(:updates))

    assert Enum.map(socket.assigns.updates, & &1.slug) == [
             "2026-02-06-phase-2",
             "2026-02-04-phase-1"
           ]

    assert Enum.map(PageLive.updates_list(), & &1.slug) == [
             "2026-02-06-phase-2",
             "2026-02-04-phase-1"
           ]
  end

  test "update mount assigns the post and raises for unknown slugs" do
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

    assert_raise OseWebWeb.NotFoundError, fn ->
      PageLive.mount(%{"slug" => "no-such-update"}, %{}, socket_for(:update))
    end
  end

  test "search live handles params through the default source" do
    results = PageLive.search_results("enterprise")
    assert Enum.any?(results, &(&1.slug == "2026-02-06-phase-2"))
    assert PageLive.search_results("") == []

    assert {:noreply, socket} =
             PageLive.handle_params(%{"q" => "phase"}, "/search", socket_for(:search))

    assert socket.assigns.query == "phase"
    assert [_ | _] = socket.assigns.results

    untouched = %Phoenix.LiveView.Socket{
      assigns: %{__changed__: %{}, live_action: :search, query: "", results: []}
    }

    assert {:noreply, ^untouched} = PageLive.handle_params(%{}, "/search", untouched)
  end

  test "resolvers fall back to the configured store and source" do
    assert {:ok, %{title: "About OSE Platform"}} =
             OseWebWeb.Resolvers.page(%{slug: "about"}, %{context: %{}})

    assert {:ok, [%{slug: "2026-02-06-phase-2"} | _]} =
             OseWebWeb.Resolvers.updates(%{}, %{context: %{}})

    assert {:ok, [%{slug: _} | _]} =
             OseWebWeb.Resolvers.search(%{query: "phase"}, %{context: %{}})
  end
end
