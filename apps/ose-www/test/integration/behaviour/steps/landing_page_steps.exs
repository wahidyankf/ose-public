defmodule OseWeb.Test.Behaviour.Integration.LandingSteps do
  @moduledoc """
  Integration steps for the landing page: the home page served through the router, with its site layout.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.ConnTest

  alias OseWeb.Test.Behaviour.Checks

  @endpoint OseWebWeb.Endpoint

  step "the app is running", context do
    context
  end

  step "the landing page is rendered", context do
    Map.put(context, :html, html_response(get(build_conn(), "/"), 200))
  end

  step "the page title is {string}", %{args: [title]} = context do
    assert context.html =~ "<title>#{title}</title>"
    context
  end

  step "the hero section displays the title {string}", %{args: [title]} = context do
    assert context.html =~ "<h1>#{title}</h1>"
    context
  end

  step "the hero section displays a description of the platform mission", context do
    assert context.html =~ "Sharia"
    context
  end

  step "the hero section contains a {string} link to {string}", %{args: [_, href]} = context do
    assert context.html =~ ~s(href="#{href}")
    context
  end

  step "the hero section contains a {string} link", %{args: [_]} = context do
    assert context.html =~ "github.com"
    context
  end

  step "the hero section shows the tagline {string}", %{args: [tagline]} = context do
    assert context.html =~ tagline
    context
  end

  step "the hero section shows the paragraph {string}", %{args: [paragraph]} = context do
    assert context.html =~ paragraph
    context
  end

  step "the home page has the heading {string}", %{args: [heading]} = context do
    assert context.html =~ "<h2>#{heading}</h2>"
    context
  end

  step "the page lists the reason {string}", %{args: [reason]} = context do
    assert context.html =~ Checks.escaped(reason)
    context
  end

  step "the page shows the note {string}", %{args: [note]} = context do
    assert context.html =~ note
    context
  end

  step "the header contains a {string} link to {string}", %{args: [_, href]} = context do
    assert context.html =~ ~s(href="#{href}")
    context
  end

  step "the footer shows the copyright line for Open Sharia Enterprise Platform under MIT",
       context do
    assert context.html =~ ~r/© \d{4} Open Sharia Enterprise Platform ·\s*<a[^>]*>MIT<\/a>/
    context
  end

  step "the footer contains a {string} link to {string}", %{args: [_, href]} = context do
    assert context.html =~ ~s(href="#{href}")
    context
  end
end
