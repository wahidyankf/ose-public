defmodule OseWeb.ContentIntegrationTest do
  @moduledoc """
  Integration proof for the content-retrieval scenarios: the file-backed
  store over a real temporary content directory, environment wiring, and
  LiveView renders through the router. Isolated local files and environment
  state only.
  """

  use ExUnit.Case, async: false

  import Phoenix.ConnTest
  import Phoenix.LiveViewTest

  alias OseWeb.Content
  alias OseWeb.Content.Adapters.FileStore
  alias OseWeb.Test.ContentDir

  @endpoint OseWebWeb.Endpoint

  setup do
    dir = ContentDir.write()
    System.delete_env("OSE_WEB_CONTENT_DIR")
    System.delete_env("OSE_WEB_SHOW_DRAFTS")
    previous_adapter = Application.get_env(:ose_web, OseWeb.Content)
    previous_dir = Application.get_env(:ose_web, :content_dir)
    Application.put_env(:ose_web, OseWeb.Content, store: FileStore)
    Application.put_env(:ose_web, :content_dir, dir)

    on_exit(fn ->
      ContentDir.remove(dir)
      System.delete_env("OSE_WEB_CONTENT_DIR")
      System.delete_env("OSE_WEB_SHOW_DRAFTS")

      if previous_adapter == nil,
        do: Application.delete_env(:ose_web, OseWeb.Content),
        else: Application.put_env(:ose_web, OseWeb.Content, previous_adapter)

      if previous_dir == nil,
        do: Application.delete_env(:ose_web, :content_dir),
        else: Application.put_env(:ose_web, :content_dir, previous_dir)
    end)

    {:ok, dir: dir}
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Retrieve a page by slug
  test "retrieves the about page from disk with title, html, and headings" do
    page = Content.get_page("about")

    assert page.title == "About OSE Platform"
    assert page.html =~ "About OSE Platform"

    assert page.headings == [
             "About OSE Platform",
             "Mission",
             "Principles",
             "Backend Languages: F# → Java → Rust → F#",
             "What's Next"
           ]
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Updates are listed newest first
  test "lists disk updates newest first" do
    assert ["2026-02-08-phase-0", "2026-02-06-phase-2", "2026-02-04-phase-1"] =
             Content.list_updates() |> Enum.map(& &1.slug)
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Each update shows title, date, summary, and tags
  test "disk updates carry title, date, summary, and tags" do
    for update <- Content.list_updates() do
      assert is_binary(update.title) and update.title != ""
      assert %DateTime{} = update.date
      assert is_binary(update.summary) and update.summary != ""
      assert [_ | _] = update.tags
    end
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Draft pages are excluded from listings
  test "excludes draft pages unless the environment shows them" do
    slugs = Content.list_updates() |> Enum.map(& &1.slug)

    refute "2026-02-09-draft" in slugs
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Non-existent slug returns null
  test "returns nil for an unknown slug on disk" do
    assert Content.get_page("nonexistent") == nil
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: The About page renders at /about with its title and content
  test "about page renders its title and headings" do
    {:ok, _view, html} = live(build_conn(), "/about")

    assert html =~ "<h1>About OSE Platform</h1>"
    assert html =~ "Mission"
    assert html =~ "Principles"
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: The Updates page lists the published updates newest first
  test "updates page lists published updates newest first" do
    {:ok, _view, html} = live(build_conn(), "/updates")

    assert html =~ "Phase 0 End"
    assert html =~ "Phase 2 End"
    assert html =~ "Phase 1 End"
    refute html =~ "Draft Post"

    assert :binary.match(html, "Phase 0 End") < :binary.match(html, "Phase 2 End")
    assert :binary.match(html, "Phase 2 End") < :binary.match(html, "Phase 1 End")
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Opening an unknown update URL returns 404
  test "unknown update url raises the not-found error" do
    assert_raise OseWebWeb.NotFoundError, fn ->
      live(build_conn(), "/updates/no-such-update")
    end
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Setting OSE_WEB_SHOW_DRAFTS to true includes draft pages in listings
  test "showing drafts includes draft pages from disk" do
    System.put_env("OSE_WEB_SHOW_DRAFTS", "true")

    try do
      assert "2026-02-09-draft" in (Content.list_updates() |> Enum.map(& &1.slug))
    after
      System.delete_env("OSE_WEB_SHOW_DRAFTS")
    end
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Content is read from the directory named by OSE_WEB_CONTENT_DIR
  test "reads updates from the OSE_WEB_CONTENT_DIR directory", %{dir: dir} do
    System.put_env("OSE_WEB_CONTENT_DIR", dir)
    Application.delete_env(:ose_web, :content_dir)

    try do
      slugs = Content.list_updates() |> Enum.map(& &1.slug)

      assert "2026-02-08-phase-0" in slugs
    after
      System.delete_env("OSE_WEB_CONTENT_DIR")
      Application.put_env(:ose_web, :content_dir, dir)
    end
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Section index files are not published as updates
  test "a section index file in updates is not listed or served", %{dir: dir} do
    File.write!(
      Path.join(dir, "updates/_index.md"),
      "---\ntitle: Project Updates\n---\n# Project Updates\n"
    )

    {:ok, _view, html} = live(build_conn(), "/updates")
    refute html =~ "Project Updates"
    assert_raise OseWebWeb.NotFoundError, fn -> live(build_conn(), "/updates/_index") end
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: The About page shows each heading once
  test "the about page shows each heading once" do
    {:ok, _view, html} = live(build_conn(), "/about")

    assert length(Regex.scan(~r/>Mission</, html)) == 1
    assert length(Regex.scan(~r/>Principles</, html)) == 1
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Headings in a page carry anchor ids
  test "about headings carry anchor ids" do
    {:ok, _view, html} = live(build_conn(), "/about")

    assert html =~ ~s(id="mission")
    assert html =~ ~s(id="principles")
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: A heading whose text ends in a hash keeps the hash
  test "about page keeps the hash of a heading that ends in one" do
    {:ok, _view, html} = live(build_conn(), "/about")

    assert html =~
             ~s(<h2 id="backend-languages-f--java--rust--f">Backend Languages: F# → Java → Rust → F#</h2>)
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Apostrophes in page text stay ASCII as on the reference site
  test "about page renders apostrophes as ASCII" do
    {:ok, _view, html} = live(build_conn(), "/about")

    assert html =~ "What&#39;s Next"
    refute html =~ "’"
  end

  defp page_html(path), do: build_conn() |> get(path) |> html_response(200)

  defp title_of(html) do
    [title] = Regex.run(~r/<title>([^<]*)<\/title>/, html, capture: :all_but_first)
    title
  end

  defp description_of(html) do
    [description] =
      Regex.run(~r/<meta name="description" content="([^"]*)"/, html, capture: :all_but_first)

    description
  end

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: Each page title ends with the site name
  test "page titles end with the site name" do
    assert title_of(page_html("/about")) == "About OSE Platform | OSE Platform"
    assert title_of(page_html("/updates")) == "Updates | OSE Platform"
    assert title_of(page_html("/updates/2026-02-06-phase-2")) == "Phase 2 End | OSE Platform"
  end

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: The about page meta description comes from its summary
  test "about page description comes from its summary" do
    assert description_of(page_html("/about")) ==
             "Learn about the Open Sharia Enterprise Platform - an open-source (MIT) Sharia-compliant enterprise solutions platform"
  end

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: The updates listing has its own meta description
  test "updates listing has its own description" do
    assert description_of(page_html("/updates")) ==
             "Weekly and monthly updates on OSE Platform development"
  end

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: An update page meta description comes from its summary
  test "update page description comes from its summary" do
    assert description_of(page_html("/updates/2026-02-06-phase-2")) ==
             "Phase two closes with the enterprise search milestone."
  end

  # @scenario specs/apps/ose/web/behaviours/backend/seo/seo.feature: A page without its own description uses the site description
  test "search page uses the site description" do
    assert description_of(page_html("/search")) ==
             "Open-source platform for Sharia-compliant enterprise solutions. Starting with Indonesian regulations, expanding to ERP, fintech, and global markets."
  end
end
