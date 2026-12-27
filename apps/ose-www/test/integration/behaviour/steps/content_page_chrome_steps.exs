defmodule OseWeb.Test.Behaviour.Integration.ContentPageChromeSteps do
  @moduledoc """
  Integration steps for the content page chrome: the About page, an update page, and the Updates listing served through
  the router over the fixture content directory.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.ConnTest
  import Phoenix.LiveViewTest

  alias OseWeb.Test.Behaviour.Checks
  alias OseWeb.Test.DiskContent

  @endpoint OseWebWeb.Endpoint

  @slugs %{
    "Phase 0 End" => "2026-02-08-phase-0",
    "Phase 1 End" => "2026-02-04-phase-1",
    "Phase 2 End" => "2026-02-06-phase-2"
  }

  # The chrome scenarios read the fixture content the former content test installed for every case.
  step "the app is running", context do
    DiskContent.install()
    context
  end

  step "a visitor opens the About page", context do
    {:ok, _, html} = live(build_conn(), "/about")
    Map.put(context, :html, html)
  end

  step "a visitor opens the update {string}", %{args: [slug]} = context do
    {:ok, _, html} = live(build_conn(), "/updates/" <> slug)
    Map.put(context, :html, html)
  end

  step "a visitor opens the Updates page", context do
    {:ok, _, html} = live(build_conn(), "/updates")
    Map.put(context, :html, html)
  end

  step "the breadcrumb of the page reads {string}", %{args: [crumb]} = context do
    [breadcrumb] = Regex.run(~r/<nav aria-label="Breadcrumb">.*?<\/nav>/s, context.html)

    case crumb do
      "Home" ->
        assert breadcrumb =~ ~s(<li><a href="/">Home</a></li>)
        refute breadcrumb =~ "/updates"

      "Home > Updates" ->
        assert breadcrumb =~
                 ~s(<li><a href="/">Home</a></li><li><a href="/updates">Updates</a></li>)
    end

    context
  end

  step "the page shows the reading time {string}", %{args: [reading]} = context do
    assert context.html =~ reading
    context
  end

  step "the page shows the date {string}", %{args: [date]} = context do
    assert context.html =~ ~s(datetime="2026-02-08T00:00:00Z">#{date}</time>)
    context
  end

  step "the page shows the tags {string} and {string}", %{args: [first, second]} = context do
    assert context.html =~ ~s(<ul class="tags" aria-label="Tags">)
    assert context.html =~ "<li>#{first}</li>"
    assert context.html =~ "<li>#{second}</li>"
    context
  end

  step "the page links to the previous update {string}", %{args: [title]} = context do
    assert context.html =~
             ~s(rel="prev" href="/updates/#{Map.fetch!(@slugs, title)}">#{title}</a>)

    context
  end

  step "the page links to the next update {string}", %{args: [title]} = context do
    assert context.html =~
             ~s(rel="next" href="/updates/#{Map.fetch!(@slugs, title)}">#{title}</a>)

    context
  end

  step "the page has the heading text {string}", %{args: [heading]} = context do
    assert context.html =~ "<h1>#{heading}</h1>"
    context
  end

  step "the page shows the introduction {string}", %{args: [intro]} = context do
    assert context.html =~ intro
    context
  end

  step "the table of contents lists the heading {string}", %{args: [heading]} = context do
    assert context.html =~ "<h3>Table of Contents</h3>"
    anchor = Checks.anchor(heading)
    assert context.html =~ ~s(<a href="#{anchor}">#{heading}</a>)
    context
  end

  step "the table of contents does not list the heading {string}", %{args: [heading]} = context do
    anchor = Checks.anchor(heading)
    refute context.html =~ ~s(<a href="#{anchor}">)
    context
  end

  step "every table of contents link points to a heading anchor on the page", context do
    anchors = Regex.scan(~r/<a href="#([^"]+)">/, context.html, capture: :all_but_first)
    assert anchors != []

    for [id] <- anchors do
      assert length(Regex.scan(~r/id="#{id}"/, context.html)) == 1
    end

    context
  end

  step "the page has no table of contents", context do
    refute context.html =~ "Table of Contents"
    context
  end
end
