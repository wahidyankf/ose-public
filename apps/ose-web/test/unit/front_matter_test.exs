defmodule OseWeb.FrontMatterTest do
  @moduledoc """
  Proof for the front-matter helpers: parsing shapes, heading extraction, and
  rendering. No files, no environment, no clock.
  """

  use ExUnit.Case, async: true

  alias OseWeb.Content.Domain.FrontMatter

  test "parses front matter and body" do
    assert {:ok, %{"title" => "T"}, "body\n"} = FrontMatter.parse("---\ntitle: T\n---\nbody\n")
  end

  test "rejects documents without front matter" do
    assert FrontMatter.parse("# Just a heading\n") == {:error, :no_front_matter}
  end

  test "rejects unclosed and invalid front matter" do
    assert FrontMatter.parse("---\ntitle: T\nbody\n") == {:error, :no_front_matter}
    assert FrontMatter.parse("---\n: bad: [yaml\n---\nbody\n") == {:error, :no_front_matter}

    assert FrontMatter.parse("---\n- just\n- a\n- list\n---\nbody\n") ==
             {:error, :no_front_matter}
  end

  test "extracts headings trimmed and in order" do
    assert FrontMatter.headings("# Title   \n\ntext\n### Deep\n") == ["Title", "Deep"]
  end

  test "renders markdown to html" do
    assert FrontMatter.render_html("# Hi\n") =~ ~s(<h1 id="hi">Hi</h1>)
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: Headings in a page carry anchor ids
  test "rendered headings carry anchor ids derived from their text" do
    html =
      OseWeb.Content.Domain.FrontMatter.render_html("## Mission\n\nBody.\n\n### Two Words!\n")

    assert html =~ ~s(<h2 id="mission">Mission</h2>)
    assert html =~ ~s(<h3 id="two-words">Two Words!</h3>)
  end
end
