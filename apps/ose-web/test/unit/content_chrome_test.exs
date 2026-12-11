defmodule OseWebWeb.ContentChromeTest do
  @moduledoc """
  Unit proof for the content page chrome: breadcrumbs, reading time, long dates,
  tag badges, the table of contents, previous and next updates, and the updates
  listing. Renders the LiveView in-process from in-memory pages; no files and no
  environment.
  """

  use ExUnit.Case, async: true

  import Phoenix.LiveViewTest, only: [rendered_to_string: 1]

  alias OseWeb.Content.Domain.FrontMatter
  alias OseWeb.Content.Domain.Page
  alias OseWeb.Content.Domain.Policy
  alias OseWebWeb.PageLive

  defp render(assigns) do
    assigns |> PageLive.render() |> rendered_to_string()
  end

  defp about(attrs \\ []) do
    struct(%Page{slug: "about", title: "About OSE Platform", html: "<h1>About</h1>"}, attrs)
  end

  defp phase_0(attrs \\ []) do
    struct(
      %Page{
        slug: "2026-02-08-phase-0",
        title: "Phase 0 End",
        date: ~U[2026-02-08 00:00:00Z],
        tags: ["phase", "compliance"],
        html: "<h1>Phase 0 End</h1>",
        reading_time: 3
      },
      attrs
    )
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: The about page shows a breadcrumb that starts at Home
  test "the about page breadcrumb starts at Home and goes no further" do
    html = render(%{live_action: :about, page: about()})

    assert html =~ ~s(<nav aria-label="Breadcrumb">)
    assert html =~ ~s(<li><a href="/">Home</a></li>)
    refute html =~ ~s(<a href="/updates">)
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: An update page shows a breadcrumb through Updates
  test "an update page breadcrumb runs from Home through Updates" do
    html =
      render(%{live_action: :update, post: phase_0(), previous_update: nil, next_update: nil})

    assert html =~ ~s(<li><a href="/">Home</a></li><li><a href="/updates">Updates</a></li>)
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: Pages show a reading time in whole minutes
  test "pages show their reading time in minutes" do
    assert render(%{live_action: :about, page: about(reading_time: 4)}) =~ "4 min read"

    assert render(%{
             live_action: :update,
             post: phase_0(),
             previous_update: nil,
             next_update: nil
           }) =~ "3 min read"
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: An update page shows its date in long form
  test "an update page shows its date in long form" do
    assert Page.long_date(~U[2026-02-08 00:00:00Z]) == "February 8, 2026"
    assert OseWeb.Content.long_date(nil) == nil

    html =
      render(%{live_action: :update, post: phase_0(), previous_update: nil, next_update: nil})

    assert html =~ ~s(datetime="2026-02-08T00:00:00Z">February 8, 2026</time>)
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: An update page shows its tags as badges
  test "an update page shows its tags as badges and omits the list when it has none" do
    html =
      render(%{live_action: :update, post: phase_0(), previous_update: nil, next_update: nil})

    assert html =~ ~s(<ul class="tags" aria-label="Tags">)
    assert html =~ "<li>phase</li>"
    assert html =~ "<li>compliance</li>"

    untagged =
      render(%{
        live_action: :update,
        post: phase_0(tags: []),
        previous_update: nil,
        next_update: nil
      })

    refute untagged =~ ~s(aria-label="Tags")
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: An update page links to the previous and next updates
  test "an update page links to the older and newer updates" do
    older = phase_0(slug: "2026-02-04-phase-1", title: "Phase 1 End")
    newer = phase_0(slug: "2026-02-08-phase-0", title: "Phase 0 End")

    html =
      render(%{
        live_action: :update,
        post: phase_0(slug: "2026-02-06-phase-2"),
        previous_update: older,
        next_update: newer
      })

    assert html =~ ~s(rel="prev" href="/updates/2026-02-04-phase-1">Phase 1 End</a>)
    assert html =~ ~s(rel="next" href="/updates/2026-02-08-phase-0">Phase 0 End</a>)
  end

  test "the first and last updates have one neighbour only" do
    html =
      render(%{
        live_action: :update,
        post: phase_0(),
        previous_update: nil,
        next_update: phase_0(slug: "x", title: "Newer")
      })

    refute html =~ ~s(rel="prev")
    assert html =~ ~s(rel="next" href="/updates/x">Newer</a>)
  end

  test "neighbours are the pages listed just before and after a slug" do
    page = fn slug -> %Page{slug: slug, title: slug, html: ""} end
    pages = [page.("newer"), page.("middle"), page.("older")]

    assert Policy.neighbours(pages, "middle") == {page.("older"), page.("newer")}
    assert Policy.neighbours(pages, "newer") == {page.("middle"), nil}
    assert Policy.neighbours(pages, "older") == {nil, page.("middle")}
    assert Policy.neighbours(pages, "absent") == {nil, nil}
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: The updates listing is titled Project Updates with an introduction
  test "the updates listing is titled Project Updates with an introduction" do
    html = render(%{live_action: :updates, updates: [phase_0()]})

    assert html =~ "<h1>Project Updates</h1>"

    assert html =~
             "Stay informed about the latest developments in the Open Sharia Enterprise Platform."

    assert html =~ ~s(<a href="/updates/2026-02-08-phase-0">Phase 0 End</a>)
    assert html =~ "February 8, 2026"
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: The table of contents lists the second to fourth level headings
  test "the table of contents lists the headings of the page" do
    html = "## Mission\n\n### Scope\n" |> FrontMatter.render_html()
    page = about(html: html, toc: FrontMatter.toc(html))
    rendered = render(%{live_action: :about, page: page})

    assert rendered =~ ~s(<aside aria-label="Table of contents">)
    assert rendered =~ "<h3>Table of Contents</h3>"
    assert rendered =~ ~s(<a href="#mission">Mission</a>)
    assert rendered =~ ~s(<a href="#scope">Scope</a>)
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: Every table of contents link points to a heading anchor on the page
  test "every table of contents link points to a heading anchor on the page" do
    html = "## Mission\n\n## Mission\n\n### Scope\n" |> FrontMatter.render_html()
    page = about(html: html, toc: FrontMatter.toc(html))
    rendered = render(%{live_action: :about, page: page})

    assert page.toc != []

    for %{id: id} <- page.toc do
      assert rendered =~ ~s(href="#%{id}") or rendered =~ ~s(href="##{id}")
      assert html =~ ~s(id="#{id}")
    end
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/content-pages/content-page-chrome.feature: A page without second to fourth level headings has no table of contents
  test "a page without second to fourth level headings has no table of contents" do
    html =
      render(%{live_action: :update, post: phase_0(), previous_update: nil, next_update: nil})

    refute html =~ "Table of Contents"
    refute html =~ ~s(aria-label="Table of contents")
  end
end
