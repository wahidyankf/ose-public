defmodule OseWebWeb.DiagramsTest do
  @moduledoc """
  Unit proof for the diagram markup: a mermaid fence renders to a mermaid code block, and the root layout loads the self-hosted mermaid script and its init script. In-process only.
  """

  use ExUnit.Case, async: true

  alias OseWeb.Content.Domain.FrontMatter
  alias OseWebWeb.Layouts
  alias Phoenix.HTML.Safe

  # @scenario specs/apps/ose/www/behaviours/frontend/diagrams/diagrams.feature: Mermaid diagrams render as pictures on the About page
  test "a mermaid fence renders to a mermaid code block and the layout loads the self-hosted scripts" do
    html = FrontMatter.render_html("```mermaid\nflowchart LR\n  A --> B\n```\n")
    assert html =~ ~s(class="mermaid")

    root = Layouts.root(%{inner_content: "", page_title: "About"})

    page =
      root
      |> Safe.to_iodata()
      |> IO.iodata_to_binary()

    assert page =~ ~s(src="/js/mermaid.min.js")
    assert page =~ ~s(src="/js/mermaid-init.js")
    refute page =~ "<script>"
  end
end
