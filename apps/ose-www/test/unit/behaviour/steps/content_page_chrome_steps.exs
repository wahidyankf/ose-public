defmodule OseWeb.Test.Behaviour.Unit.ContentPageChromeSteps do
  @moduledoc """
  Unit steps for the content page chrome: the About page, an update page, and the updates listing, rendered in process
  from in-memory pages. No files and no environment.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.LiveViewTest, only: [rendered_to_string: 1]

  alias OseWeb.Content.Domain.FrontMatter
  alias OseWeb.Content.Domain.Page
  alias OseWeb.Test.Behaviour.Checks
  alias OseWebWeb.PageLive

  @updates %{
    "Phase 0 End" => "2026-02-08-phase-0",
    "Phase 1 End" => "2026-02-04-phase-1",
    "Phase 2 End" => "2026-02-06-phase-2"
  }

  @about_markdown "# About OSE Platform\n\n## Mission\n\n## Mission\n\n### Scope\n\n## Principles\n"

  step "the app is running", context do
    context
  end

  step "a visitor opens the About page", context do
    html = FrontMatter.render_html(@about_markdown)

    tree = FrontMatter.body_tree(@about_markdown)

    page = %Page{
      slug: "about",
      title: "About OSE Platform",
      html: html,
      body: tree,
      reading_time: 1,
      toc: FrontMatter.toc(tree)
    }

    rendered = render(%{live_action: :about, page: page})

    context
    |> Map.put(:page, page)
    |> Map.put(:rendered, rendered)
  end

  step "a visitor opens the update {string}", %{args: [slug]} = context do
    {post, previous, next} = update_page(slug)

    rendered =
      render(%{live_action: :update, post: post, previous_update: previous, next_update: next})

    context
    |> Map.put(:post, post)
    |> Map.put(:rendered, rendered)
  end

  step "a visitor opens the Updates page", context do
    Map.put(context, :rendered, render(%{live_action: :updates, updates: [phase_0()]}))
  end

  step "the breadcrumb of the page reads {string}", %{args: [crumb]} = context do
    html = context.rendered
    assert html =~ ~s(<nav aria-label="Breadcrumb">)

    case crumb do
      "Home" ->
        assert html =~ ~s(<li><a href="/">Home</a></li>)
        refute html =~ ~s(<a href="/updates">)

      "Home > Updates" ->
        assert html =~ ~s(<li><a href="/">Home</a></li><li><a href="/updates">Updates</a></li>)
    end

    context
  end

  step "the page shows the reading time {string}", %{args: [reading]} = context do
    assert context.rendered =~ reading
    # The update page's reading time in whole minutes, as the scenario's original assertion.
    assert render(%{
             live_action: :update,
             post: phase_0(),
             previous_update: nil,
             next_update: nil
           }) =~ "3 min read"

    context
  end

  step "the page shows the date {string}", %{args: [date]} = context do
    assert Page.long_date(~U[2026-02-08 00:00:00Z]) == date
    assert OseWeb.Content.long_date(nil) == nil
    assert context.rendered =~ ~s(datetime="2026-02-08T00:00:00Z">#{date}</time>)
    context
  end

  step "the page shows the tags {string} and {string}", %{args: [first, second]} = context do
    assert context.rendered =~ ~s(<ul class="tags" aria-label="Tags">)
    assert context.rendered =~ "<li>#{first}</li>"
    assert context.rendered =~ "<li>#{second}</li>"

    untagged =
      render(%{
        live_action: :update,
        post: phase_0(tags: []),
        previous_update: nil,
        next_update: nil
      })

    refute untagged =~ ~s(aria-label="Tags")
    context
  end

  step "the page links to the previous update {string}", %{args: [title]} = context do
    slug = Map.fetch!(@updates, title)
    assert context.rendered =~ ~s(rel="prev" href="/updates/#{slug}">#{title}</a>)
    context
  end

  step "the page links to the next update {string}", %{args: [title]} = context do
    slug = Map.fetch!(@updates, title)
    assert context.rendered =~ ~s(rel="next" href="/updates/#{slug}">#{title}</a>)
    context
  end

  step "the page has the heading text {string}", %{args: [heading]} = context do
    assert context.rendered =~ "<h1>#{heading}</h1>"
    context
  end

  step "the page shows the introduction {string}", %{args: [intro]} = context do
    assert context.rendered =~ intro
    assert context.rendered =~ ~s(<a href="/updates/2026-02-08-phase-0">Phase 0 End</a>)
    assert context.rendered =~ "February 8, 2026"
    context
  end

  step "the table of contents lists the heading {string}", %{args: [heading]} = context do
    assert context.rendered =~ ~s(<aside aria-label="Table of contents">)
    assert context.rendered =~ "<h3>Table of Contents</h3>"
    assert context.rendered =~ ~s(<a href="#{Checks.anchor(heading)}">#{heading}</a>)
    context
  end

  step "the table of contents does not list the heading {string}", %{args: [heading]} = context do
    refute context.rendered =~ ~s(<a href="#{Checks.anchor(heading)}">#{heading}</a>)
    context
  end

  step "every table of contents link points to a heading anchor on the page", context do
    assert context.page.toc != []

    for %{id: id} <- context.page.toc do
      assert context.rendered =~ ~s(href="##{id}")
      assert context.page.html =~ ~s(id="#{id}")
    end

    context
  end

  step "the page has no table of contents", context do
    refute context.rendered =~ "Table of Contents"
    refute context.rendered =~ ~s(aria-label="Table of contents")
    context
  end

  defp render(assigns) do
    assigns
    |> PageLive.render()
    |> rendered_to_string()
  end

  defp update_page("2026-02-06-phase-2") do
    older = phase_0(slug: "2026-02-04-phase-1", title: "Phase 1 End")
    newer = phase_0(slug: "2026-02-08-phase-0", title: "Phase 0 End")
    {phase_0(slug: "2026-02-06-phase-2"), older, newer}
  end

  defp update_page("2026-02-08-phase-0"), do: {phase_0(), nil, nil}

  defp phase_0(attrs \\ []) do
    struct(
      %Page{
        slug: "2026-02-08-phase-0",
        title: "Phase 0 End",
        date: ~U[2026-02-08 00:00:00Z],
        tags: ["phase", "compliance"],
        html: "<h1>Phase 0 End</h1>",
        body: FrontMatter.body_tree("# Phase 0 End\n"),
        reading_time: 3
      },
      attrs
    )
  end
end
