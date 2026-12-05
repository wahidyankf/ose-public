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
    assert FrontMatter.render_html("# Hi\n") =~ "<h1>"
  end
end
