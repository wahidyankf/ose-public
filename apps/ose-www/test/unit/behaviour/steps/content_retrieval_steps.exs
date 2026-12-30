defmodule OseWeb.Test.Behaviour.Unit.ContentRetrievalSteps do
  @moduledoc """
  Unit steps for content retrieval: the Content facade and the LiveView's page and listing helpers over in-memory
  stores, the file store over an in-memory file system, and the build-time snapshot read through a counting file double.
  No real directory is read. A scenario that names no store renders the About page from markdown in process.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.LiveViewTest, only: [rendered_to_string: 1]

  alias OseWeb.Content
  alias OseWeb.Content.Adapters.FileStore
  alias OseWeb.Content.Adapters.SnapshotStore
  alias OseWeb.Content.Domain.FrontMatter
  alias OseWeb.Content.Domain.Page
  alias OseWeb.Test.Behaviour.Checks
  alias OseWeb.Test.FakeFileSystem
  alias OseWeb.Test.FakeStore
  alias OseWebWeb.PageLive

  @draft_slug "2026-02-09-draft"
  @about_markdown "# About OSE Platform\n\n## Mission\n\nBody.\n\n## Backend Languages: F# → Java → Rust → F#\n\n## What's Next\n"

  step "the content repository contains a page with slug {string}", %{args: [_]} = context do
    Map.put(context, :store, FakeStore.handle())
  end

  step "the content repository contains no page with slug {string}", %{args: [_]} = context do
    Map.put(context, :store, FakeStore.handle())
  end

  step "the content repository contains multiple update posts", context do
    Map.put(context, :store, FakeStore.handle())
  end

  step "the content repository contains a draft page", context do
    Map.put(context, :store, FakeStore.handle())
  end

  step "the OSE_WEB_SHOW_DRAFTS environment variable is not set", context do
    Map.put(context, :show_drafts, false)
  end

  step "the OSE_WEB_SHOW_DRAFTS environment variable is {string}", %{args: [value]} = context do
    Map.put(context, :show_drafts, value == "true")
  end

  step "the site content directory is the content source of the build", context do
    files = %{
      "/named/updates/2026-02-08-phase-0.md" =>
        "---\ntitle: Phase 0 End\ndate: 2026-02-08T00:00:00Z\n---\n# Phase 0 End\n"
    }

    Map.put(context, :store, FileStore.new("/named", FakeFileSystem.io(files)))
  end

  step "the updates directory contains a section index file named {string}",
       %{args: [name]} = context do
    files = %{
      "/c/updates/#{name}" => "---\ntitle: Project Updates\n---\n# Project Updates\n",
      "/c/updates/2026-02-04-phase-1.md" =>
        "---\ntitle: P1\ndate: 2026-02-04T00:00:00Z\n---\n# P1\n"
    }

    Map.put(context, :store, FileStore.new("/c", FakeFileSystem.io(files)))
  end

  step "the content directory has been compiled into the build", context do
    counter = :counters.new(1, [])

    {base, disk} =
      FakeFileSystem.mutable(%{
        "/c/about.md" => "---\ntitle: About\n---\n# About\n",
        "/c/updates/2026-02-04-phase-1.md" =>
          "---\ntitle: Phase 1 End\ndate: 2026-02-04T00:00:00Z\n---\n# Phase 1 End\n"
      })

    io = %{base | read: fn path -> :counters.add(counter, 1, 1) && base.read.(path) end}
    store = FileStore.new("/c", io)
    snapshot = SnapshotStore.build(store)

    context
    |> Map.put(:snapshot, snapshot)
    |> Map.put(:disk, disk)
    |> Map.put(:disk_store, store)
    |> Map.put(:counter, counter)
    |> Map.put(:reads_at_build, :counters.get(counter, 1))
  end

  step "an update file is changed on disk after the build", context do
    FakeFileSystem.write(
      context.disk,
      "/c/updates/2026-02-04-phase-1.md",
      "---\ntitle: Phase 1 Changed\ndate: 2026-02-04T00:00:00Z\n---\n# Phase 1 Changed\n"
    )

    context
  end

  step "the content service retrieves the page by slug {string}", %{args: [slug]} = context do
    Map.put(context, :page, Content.get_page(slug, store(context)))
  end

  step "the content service lists all updates", context do
    Map.put(
      context,
      :updates,
      Content.list_updates(store(context), Map.get(context, :show_drafts, false))
    )
  end

  step "the response contains the page title", context do
    assert context.page.title == "About OSE Platform"
    context
  end

  step "the response contains rendered HTML content", context do
    assert context.page.html =~ "<h1>About OSE Platform</h1>"
    context
  end

  step "the response contains extracted headings", context do
    assert context.page.headings == ["Mission", "Principles"]
    context
  end

  step "the updates are returned sorted by date descending", context do
    assert Enum.map(context.updates, & &1.slug) == ["2026-02-06-phase-2", "2026-02-04-phase-1"]
    context
  end

  step "each update contains title, date, summary, and tags", context do
    Checks.assert_update_fields(context.updates)
    context
  end

  step "the draft page is not included in the results", context do
    refute @draft_slug in Enum.map(context.updates, & &1.slug)
    context
  end

  step "the draft page is included in the results", context do
    assert @draft_slug in Enum.map(context.updates, & &1.slug)
    context
  end

  step "the response is null", context do
    assert context.page == nil
    context
  end

  step "every listed update is one of the files in that directory", context do
    assert [%{slug: "2026-02-08-phase-0"}] = context.updates
    context
  end

  step "a visitor opens the Updates page", context do
    Map.put(
      context,
      :listing,
      PageLive.updates_list(store(context), Map.get(context, :show_drafts, false))
    )
  end

  step "the update titles are listed newest first", context do
    assert Enum.map(context.listing, & &1.slug) == ["2026-02-06-phase-2", "2026-02-04-phase-1"]
    html = render(%{live_action: :updates, updates: context.listing})
    assert html =~ "Phase 2 End"
    assert html =~ "Phase 1 End"
    context
  end

  step "no update title {string} is listed", %{args: [title]} = context do
    refute Enum.any?(context.listing, &(&1.title == title))
    context
  end

  step "a visitor requests the path {string}", %{args: [path]} = context do
    "/updates/" <> slug = path
    assert PageLive.update_page(slug, store(context)) == nil
    Map.put(context, :status, 404)
  end

  step "the path response status is {int}", %{args: [status]} = context do
    assert context.status == status
    context
  end

  step "a visitor opens the update page for the slug {string}", %{args: [slug]} = context do
    assert PageLive.update_page(slug, store(context)) == nil
    Map.put(context, :status, 404)
  end

  step "the response status is {int}", %{args: [status]} = context do
    assert context.status == status
    context
  end

  step "a visitor opens the About page", context do
    rendered =
      case Map.fetch(context, :store) do
        {:ok, store} ->
          render(%{live_action: :about, page: PageLive.about_page(store)})

        :error ->
          page = %Page{
            slug: "about",
            title: "About OSE Platform",
            html: FrontMatter.render_html(@about_markdown),
            body: FrontMatter.body_tree(@about_markdown)
          }

          render(%{live_action: :about, page: page})
      end

    Map.put(context, :rendered, rendered)
  end

  step "the page heading is the title of the About page", context do
    assert context.rendered =~ "<h1>About OSE Platform</h1>"
    context
  end

  step "the page shows the headings of the About page", context do
    assert context.rendered =~ "Mission body."
    refute context.rendered =~ "<h2>Mission</h2>"
    refute context.rendered =~ "<h2>Principles</h2>"
    context
  end

  step "the heading {string} appears once in the page", %{args: [heading]} = context do
    assert Checks.heading_count(context.rendered, heading) == 1
    context
  end

  step "the heading {string} has the anchor id {string}", %{args: [heading, id]} = context do
    assert context.rendered =~ ~s(id="#{id}">#{Checks.escaped(heading)}</h)
    context
  end

  step "the page has the heading text {string}", %{args: [heading]} = context do
    assert context.rendered =~ Checks.heading_pattern(heading)
    context
  end

  step "a visitor opening the Updates page sees the content compiled into the build", context do
    handle = SnapshotStore.handle(context.snapshot)
    assert %{title: "About"} = SnapshotStore.get_page(handle, "about")

    assert [%{slug: "2026-02-04-phase-1", title: "Phase 1 End"}] =
             SnapshotStore.list_updates(handle)

    assert context.reads_at_build > 0
    assert :counters.get(context.counter, 1) == context.reads_at_build

    # The disk did change: the file store, which reads the directory again, now serves the changed title.
    assert [%{title: "Phase 1 Changed"}] = FileStore.list_updates(context.disk_store)
    context
  end

  defp store(context), do: Map.get_lazy(context, :store, &FakeStore.handle/0)

  defp render(assigns) do
    assigns
    |> PageLive.render()
    |> rendered_to_string()
  end
end
