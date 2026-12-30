defmodule OseWeb.Test.Behaviour.Integration.ContentRetrievalSteps do
  @moduledoc """
  Integration steps for content retrieval: the file-backed store over the fixture content directory, the environment
  settings that choose it and show drafts, and the About and Updates pages through the router. The background installs
  the fixture directory and restores the previous settings when the scenario ends.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.ConnTest
  import Phoenix.LiveViewTest

  alias OseWeb.Content
  alias OseWeb.Content.Adapters.CompiledSnapshot
  alias OseWeb.Content.Adapters.SnapshotStore
  alias OseWeb.Test.Behaviour.Checks
  alias OseWeb.Test.DiskContent

  @endpoint OseWebWeb.Endpoint

  @draft_slug "2026-02-09-draft"

  step "the content repository contains a page with slug {string}", %{args: [_]} = context do
    context
  end

  step "the content repository contains no page with slug {string}", %{args: [_]} = context do
    context
  end

  step "the content repository contains multiple update posts", context do
    context
  end

  step "the content repository contains a draft page", context do
    context
  end

  step "the OSE_WEB_SHOW_DRAFTS environment variable is not set", context do
    System.delete_env("OSE_WEB_SHOW_DRAFTS")
    context
  end

  step "the OSE_WEB_SHOW_DRAFTS environment variable is {string}", %{args: [value]} = context do
    System.put_env("OSE_WEB_SHOW_DRAFTS", value)
    context
  end

  step "the site content directory is the content source of the build", context do
    previous = SnapshotStore.override()
    SnapshotStore.reset()
    ExUnit.Callbacks.on_exit(fn -> DiskContent.put_back(previous) end)
    Map.put(context, :content_dir, CompiledSnapshot.content_dir())
  end

  step "every listed update is one of the files in that directory", context do
    files =
      context.content_dir
      |> Path.join("updates")
      |> File.ls!()
      |> Enum.filter(&String.ends_with?(&1, ".md"))
      |> Enum.map(&Path.basename(&1, ".md"))

    assert context.updates != []
    assert Enum.all?(context.updates, &(&1.slug in files))
    context
  end

  step "the updates directory contains a section index file named {string}",
       %{args: [name]} = context do
    dir = DiskContent.dir()

    dir
    |> Path.join("updates/#{name}")
    |> File.write!("---\ntitle: Section Index Marker\n---\n# Section Index Marker\n")

    DiskContent.publish(dir)
    context
  end

  step "the content repository holds the fixture content", context do
    context
  end

  step "the content service retrieves the page by slug {string}", %{args: [slug]} = context do
    page = Content.get_page(slug)
    Map.put(context, :page, page)
  end

  step "the content service lists all updates", context do
    Map.put(context, :updates, Content.list_updates())
  end

  step "the response contains the page title", context do
    assert context.page.title == "About OSE Platform"
    context
  end

  step "the response contains rendered HTML content", context do
    assert context.page.html =~ "About OSE Platform"
    context
  end

  step "the response contains extracted headings", context do
    assert context.page.headings == [
             "About OSE Platform",
             "Mission",
             "Principles",
             "Backend Languages: F# → Java → Rust → F#",
             "What's Next"
           ]

    context
  end

  step "the updates are returned sorted by date descending", context do
    assert ["2026-02-08-phase-0", "2026-02-06-phase-2", "2026-02-04-phase-1"] =
             Enum.map(context.updates, & &1.slug)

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

  step "a visitor opens the Updates page", context do
    {:ok, _, html} = live(build_conn(), "/updates")
    Map.put(context, :html, html)
  end

  step "the update titles are listed newest first", context do
    html = context.html
    assert html =~ "Phase 0 End"
    assert html =~ "Phase 2 End"
    assert html =~ "Phase 1 End"
    refute html =~ "Draft Post"
    assert :binary.match(html, "Phase 0 End") < :binary.match(html, "Phase 2 End")
    assert :binary.match(html, "Phase 2 End") < :binary.match(html, "Phase 1 End")
    context
  end

  step "no update title {string} is listed", %{args: [title]} = context do
    refute context.html =~ title
    context
  end

  step "a visitor opens the update page for the slug {string}", %{args: [slug]} = context do
    assert_raise OseWebWeb.NotFoundError, fn -> live(build_conn(), "/updates/" <> slug) end
    Map.put(context, :status, 404)
  end

  step "the response status is {int}", %{args: [status]} = context do
    assert context.status == status
    context
  end

  step "a visitor opens the About page", context do
    {:ok, _, html} = live(build_conn(), "/about")
    Map.put(context, :html, html)
  end

  step "the page heading is the title of the About page", context do
    assert context.html =~ "<h1>About OSE Platform</h1>"
    context
  end

  step "the page shows the headings of the About page", context do
    assert context.html =~ "Mission"
    assert context.html =~ "Principles"
    context
  end

  step "the heading {string} appears once in the page", %{args: [heading]} = context do
    assert Checks.heading_count(context.html, heading) == 1
    context
  end

  step "the heading {string} has the anchor id {string}", %{args: [heading, id]} = context do
    assert context.html =~ ~s(id="#{id}">#{Checks.escaped(heading)}</h)
    context
  end

  step "the page has the heading text {string}", %{args: [heading]} = context do
    assert context.html =~ Checks.heading_pattern(heading)
    context
  end

  step "the content directory has been compiled into the build", context do
    dir = DiskContent.dir()
    :ok = DiskContent.publish(dir)
    Map.put(context, :content_dir, dir)
  end

  step "an update file is changed on disk after the build", context do
    context.content_dir
    |> Path.join("updates/2026-02-04-phase-1.md")
    |> File.write!("---\ntitle: Changed Title\ndate: 2026-02-04T00:00:00Z\n---\n# Changed\n")

    context
  end

  step "a visitor opening the Updates page sees the content compiled into the build", context do
    titles =
      SnapshotStore.new()
      |> SnapshotStore.list_updates()
      |> Enum.map(& &1.title)

    assert "Phase 1 End" in titles
    refute "Changed Title" in titles
    context
  end
end
