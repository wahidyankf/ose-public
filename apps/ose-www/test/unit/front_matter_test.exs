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

  test "heading texts come from the rendered headings, trimmed and in order" do
    html = FrontMatter.render_html("# Title   \n\ntext\n### Deep\n")

    assert FrontMatter.heading_texts(html) == ["Title", "Deep"]
  end

  test "the table of contents keeps the second to fourth level headings only" do
    html = FrontMatter.render_html("# Title\n\n## Two\n\n##### Five\n\n### Three\n")

    texts =
      html
      |> FrontMatter.toc()
      |> Enum.map(& &1.text)

    assert texts == ["Two", "Three"]
  end

  test "headings inside fenced code are not in the table of contents" do
    html = FrontMatter.render_html("```\n## Not a heading\n```\n\n## Real\n")

    ids =
      html
      |> FrontMatter.toc()
      |> Enum.map(& &1.id)

    assert ids == ["real"]
  end

  test "repeated headings get distinct table of contents ids" do
    html = FrontMatter.render_html("## Notes\n\n## Notes\n")

    notes_ids =
      html
      |> FrontMatter.toc()
      |> Enum.map(& &1.id)

    assert notes_ids == ["notes", "notes-1"]
  end

  test "reading time is at least one minute and rounds up at 200 words" do
    assert FrontMatter.reading_time("") == 1
    words_200 = String.duplicate("word ", 200)

    assert FrontMatter.reading_time(words_200) == 1
    words_201 = String.duplicate("word ", 201)

    assert FrontMatter.reading_time(words_201) == 2
  end

  test "renders markdown to html" do
    assert FrontMatter.render_html("# Hi\n") =~ ~s(<h1 id="hi">Hi</h1>)
  end

  # @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Headings in a page carry anchor ids
  test "rendered headings carry anchor ids derived from their text" do
    html =
      FrontMatter.render_html("## Mission\n\nBody.\n\n### Two Words!\n")

    assert html =~ ~s(<h2 id="mission">Mission</h2>)
    assert html =~ ~s(<h3 id="two-words">Two Words!</h3>)
  end

  # @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: A heading whose text ends in a hash keeps the hash
  test "a heading ending in a hash keeps the hash and its anchor id" do
    html = FrontMatter.render_html("## The Backend Language Odyssey: F# → Java → Rust → F#\n")

    assert html =~
             ~s(<h2 id="the-backend-language-odyssey-f--java--rust--f">The Backend Language Odyssey: F# → Java → Rust → F#</h2>)
  end

  test "a closing hash preceded by a space is still stripped" do
    assert FrontMatter.render_html("## Title #\n") =~ ~s(<h2 id="title">Title</h2>)
  end

  test "repeated heading texts get distinct anchor ids" do
    html = FrontMatter.render_html("## A\n\n## A-2\n\n## A\n\n## A\n")

    assert html =~ ~s(<h2 id="a">A</h2>)
    assert html =~ ~s(<h2 id="a-2">A-2</h2>)
    assert html =~ ~s(<h2 id="a-1">A</h2>)
    assert html =~ ~s(<h2 id="a-3">A</h2>)
  end

  test "a heading after a closed fence keeps its hash" do
    html = FrontMatter.render_html("```\ncode\n```\n\n## Language C#\n")

    assert html =~ ~s(<h2 id="language-c">Language C#</h2>)
  end

  test "heading markup and entities give a plain anchor" do
    assert FrontMatter.render_html("## Tom & Jerry `code`\n") =~ ~s(id="tom--jerry-code")
  end

  test "hashes inside fenced code are left as written" do
    html = FrontMatter.render_html("```\n## C#\n```\n")

    assert html =~ "## C#"
    refute html =~ <<0xE000::utf8>>
  end

  # @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Apostrophes in page text stay ASCII as on the reference site
  test "apostrophes and quotes stay ASCII" do
    html = FrontMatter.render_html("## What's Next\n\nIt's \"quoted\" -- ok.\n")

    assert html =~ ~s(<h2 id="whats-next">What&#39;s Next</h2>)
    assert html =~ "It&#39;s"
    refute html =~ "’"
  end
end
