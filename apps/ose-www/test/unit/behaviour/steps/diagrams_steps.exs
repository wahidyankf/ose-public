defmodule OseWeb.Test.Behaviour.Unit.DiagramsSteps do
  @moduledoc """
  Unit steps for the diagrams feature: a mermaid fence renders to a mermaid block, and the root layout loads the
  self-hosted mermaid script and its init script without an inline script. In process only.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions

  alias OseWeb.Content.Domain.FrontMatter
  alias OseWeb.Test.RootLayout

  step "the app is running", context do
    context
  end

  step "a visitor opens the About page", context do
    diagram = FrontMatter.render_html("```mermaid\nflowchart LR\n  A --> B\n```\n")
    Map.put(context, :diagram, diagram)
  end

  step "the page shows a rendered diagram", context do
    assert context.diagram =~ ~s(class="mermaid")
    context
  end

  step "the page reports no content security policy violation", context do
    page = RootLayout.html()
    assert page =~ ~s(src="/js/mermaid.min.js")
    assert page =~ ~s(src="/js/mermaid-init.js")
    refute page =~ "<script>"
    context
  end
end
