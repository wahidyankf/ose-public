defmodule OseWeb.Test.Behaviour.Unit.LandingSteps do
  @moduledoc """
  Unit steps for the landing page: the home page rendered in process from the LiveView's static data, and the header and
  footer of the root layout every page shares.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.LiveViewTest, only: [rendered_to_string: 1]

  alias OseWeb.Test.Behaviour.Checks
  alias OseWeb.Test.RootLayout
  alias OseWebWeb.PageLive

  step "the app is running", context do
    context
  end

  step "the landing page is rendered", context do
    html =
      %{live_action: :home}
      |> Map.merge(PageLive.home_data())
      |> PageLive.render()
      |> rendered_to_string()

    Map.put(context, :html, html)
  end

  step "the page title is {string}", %{args: [title]} = context do
    assert PageLive.meta(:home, nil).title == title
    context
  end

  step "the hero section displays the title {string}", %{args: [title]} = context do
    assert PageLive.home_data().title == title
    assert context.html =~ "<h1>#{title}</h1>"
    context
  end

  step "the hero section displays a description of the platform mission", context do
    data = PageLive.home_data()
    assert data.mission =~ "Sharia"
    assert context.html =~ data.mission
    context
  end

  step "the hero section contains a {string} link to {string}",
       %{args: [label, href]} = context do
    assert context.html =~ ~s(href="#{href}")
    assert context.html =~ "#{label} →"
    context
  end

  step "the hero section contains a {string} link", %{args: [label]} = context do
    assert context.html =~ "#{label} →"
    assert context.html =~ "github.com"
    context
  end

  step "the hero section shows the tagline {string}", %{args: [tagline]} = context do
    assert context.html =~ "<strong>#{tagline}</strong>"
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
    assert context.html =~ "<strong>#{Checks.escaped(reason)}</strong>"
    context
  end

  step "the page shows the note {string}", %{args: [note]} = context do
    assert context.html =~ "<p>#{note}</p>"
    context
  end

  step "the header contains a {string} link to {string}", %{args: [label, href]} = context do
    html = RootLayout.html()
    assert html =~ ~s(href="#{href}")
    assert html =~ ">#{label}</a>"
    context
  end

  step "the page has an icon link named {string} to {string}", %{args: [name, href]} = context do
    assert context.html =~ ~s(<a href="#{href}" aria-label="#{name}")
    assert context.html =~ "<svg"
    context
  end

  step "the footer shows the copyright line for Open Sharia Enterprise Platform under MIT",
       context do
    assert RootLayout.html() =~ ~r/© \d{4} Open Sharia Enterprise Platform ·\s*<a[^>]*>MIT<\/a>/
    context
  end

  step "the footer contains a {string} link to {string}", %{args: [label, href]} = context do
    html = RootLayout.html()
    assert html =~ ~s(href="#{href}")
    assert html =~ ">#{label}</a>"
    context
  end
end
