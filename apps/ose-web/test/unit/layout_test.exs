defmodule OseWebWeb.LayoutTest do
  @moduledoc """
  Unit proof for the site header and footer every page shares. The root layout
  renders in-process from plain assigns.
  """

  use ExUnit.Case, async: true

  alias OseWebWeb.Layouts

  defp root_html do
    %{inner_content: "", page_title: "OSE Platform"}
    |> Layouts.root()
    |> Phoenix.HTML.Safe.to_iodata()
    |> IO.iodata_to_binary()
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The header links to Updates, About, Documentation, and GitHub
  test "header links to updates, about, documentation, and github" do
    html = root_html()

    assert html =~ ~s(href="/updates")
    assert html =~ ~s(href="/about")
    assert html =~ ~s(href="https://github.com/wahidyankf/ose-public/tree/main/docs")
    assert html =~ ~s(href="https://github.com/wahidyankf/ose-public")
    assert html =~ ">Documentation</a>"
  end

  # @scenario specs/apps/ose/web/behaviours/frontend/landing/landing-page.feature: The footer shows the copyright line and the AyoKoding link
  test "footer shows the copyright line under MIT and the AyoKoding link" do
    html = root_html()

    assert html =~ ~r/© \d{4} Open Sharia Enterprise Platform ·\s*<a[^>]*>MIT<\/a>/
    assert html =~ ~s(href="https://www.ayokoding.com")
  end
end
