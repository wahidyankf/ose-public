defmodule OseWebWeb.ContentChromeTest do
  @moduledoc """
  Unit proof for content chrome rules that no scenario states: the first and last updates have one neighbour only, and
  neighbours are the pages listed just before and after a slug. The chrome scenarios run through ExBdd in
  behaviour_scenarios_test.exs.
  """

  use ExUnit.Case, async: true

  import Phoenix.LiveViewTest, only: [rendered_to_string: 1]

  alias OseWeb.Content.Domain.FrontMatter
  alias OseWeb.Content.Domain.Page
  alias OseWeb.Content.Domain.Policy
  alias OseWebWeb.PageLive

  defp render(assigns) do
    assigns
    |> PageLive.render()
    |> rendered_to_string()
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

  test "pages show their reading time in minutes" do
    assert render(%{live_action: :about, page: about(reading_time: 4)}) =~ "4 min read"

    assert render(%{
             live_action: :update,
             post: phase_0(),
             previous_update: nil,
             next_update: nil
           }) =~ "3 min read"
  end

  test "the table of contents lists the second to fourth level headings of the page" do
    markdown = "## Mission\n\n### Scope\n"
    tree = FrontMatter.body_tree(markdown)
    page = about(html: FrontMatter.render_html(markdown), body: tree, toc: FrontMatter.toc(tree))
    rendered = render(%{live_action: :about, page: page})

    assert rendered =~ ~s(<aside aria-label="Table of contents">)
    assert rendered =~ "<h3>Table of Contents</h3>"
    assert rendered =~ ~s(<a href="#mission">Mission</a>)
    assert rendered =~ ~s(<a href="#scope">Scope</a>)
  end

  defp about(attrs) do
    struct(%Page{slug: "about", title: "About OSE Platform", html: "<h1>About</h1>"}, attrs)
  end
end
