defmodule OseWebWeb.DiagramsIntegrationTest do
  @moduledoc """
  Integration proof for the diagram scripts: the about page references the self-hosted mermaid scripts, and the init script is served from the site origin.
  """

  use ExUnit.Case, async: false

  import Phoenix.ConnTest

  @endpoint OseWebWeb.Endpoint

  # @scenario specs/apps/ose/www/behaviours/frontend/diagrams/diagrams.feature: Mermaid diagrams render as pictures on the About page
  test "the about page loads the self-hosted mermaid scripts and the init script is served" do
    html =
      build_conn()
      |> get("/about")
      |> html_response(200)

    assert html =~ ~s(src="/js/mermaid.min.js")

    init = get(build_conn(), "/js/mermaid-init.js")
    assert init.status == 200
  end
end
