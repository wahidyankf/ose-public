defmodule OseWeb.MarkdownBodyTest do
  use ExUnit.Case, async: true

  import Phoenix.LiveViewTest, only: [rendered_to_string: 1]

  alias OseWeb.Content.Domain.FrontMatter
  alias OseWebWeb.MarkdownBody

  # The HTML the page shows for one markdown body, rendered through the HEEx component.
  defp html(markdown) do
    markdown
    |> FrontMatter.body_tree()
    |> then(&MarkdownBody.markdown_body(%{nodes: &1}))
    |> rendered_to_string()
  end

  test "a script in the markdown shows its text and never becomes a tag" do
    out = html("<script>alert(1)</script>\n")

    refute out =~ "<script"
    assert out =~ "alert(1)"
  end

  test "text is escaped by the template" do
    assert html("1 < 2 & 3\n") =~ "1 &lt; 2 &amp; 3"
  end

  test "a javascript link keeps its text and loses its href" do
    out = html("[click](javascript:alert(1))\n")

    assert out =~ "click"
    refute out =~ "javascript"
    refute out =~ "href"
  end

  test "a control character inside a link scheme does not hide it" do
    out = html("<a href=\"java\tscript:alert(1)\">x</a>\n")

    refute String.downcase(out) =~ "javascript"
    refute out =~ "href"
  end

  test "https, mailto, relative, and fragment links keep their href" do
    assert html("[a](https://example.com/page)\n") =~ ~s(href="https://example.com/page")
    assert html("[b](mailto:someone@example.com)\n") =~ ~s(href="mailto:someone@example.com")
    assert html("[c](/about)\n") =~ ~s(href="/about")
    assert html("[d](#section)\n") =~ ~s(href="#section")
  end

  test "a heading has the id that the HTML version gives it" do
    markdown = "## A\n\n## A\n"

    assert FrontMatter.render_html(markdown) =~ ~s(<h2 id="a-1">A</h2>)
    assert html(markdown) =~ ~s(<h2 id="a-1">A</h2>)
  end

  test "an unknown tag shows its children without the tag" do
    out = html("<marquee>hi</marquee>\n")

    refute out =~ "marquee"
    assert out =~ "hi"
  end

  test "every tag of the page vocabulary renders as its element" do
    element_tags =
      ~w(a blockquote code del div em h1 h2 h3 h4 h5 h6 li ol p pre span strong sub sup table tbody td th thead tr ul)

    void_tags = ~w(br hr img input)

    nodes =
      Enum.map(element_tags, &%{tag: &1, attrs: [], children: ["x"]}) ++
        Enum.map(void_tags, &%{tag: &1, attrs: [], children: []})

    out = rendered_to_string(MarkdownBody.markdown_body(%{nodes: nodes}))

    for tag <- element_tags, do: assert(out =~ "<#{tag}>x</#{tag}>")
    for tag <- void_tags, do: assert(out =~ "<#{tag}>")
  end

  test "attributes keep the allow-list and drop the rest" do
    node = fn attrs -> %{tag: "p", attrs: attrs, children: ["t"]} end

    out =
      rendered_to_string(
        MarkdownBody.markdown_body(%{
          nodes: [
            node.([{"class", "kept"}, {"onclick", "dropped()"}]),
            node.([{"style", "text-align: right;"}, {"style", "color: red"}]),
            node.([{"href", "/relative"}, {"src", "data:text/html,x"}])
          ]
        })
      )

    assert out =~ ~s(class="kept")
    refute out =~ "onclick"
    assert out =~ ~s(style="text-align: right;")
    refute out =~ "color"
    assert out =~ ~s(href="/relative")
    refute out =~ "data:"
  end

  test "a heading inside a quote gets an id, and a comment is dropped" do
    out = html("> ## Quoted\n\n<!-- private note -->\n\nText.\n")

    assert out =~ ~s(<h2 id="quoted">Quoted</h2>)
    refute out =~ "private note"
    assert out =~ "Text."
  end

  test "every table of contents id is the id of a heading in the page" do
    markdown = "## A\n\n> ## A\n\n### Tom & Jerry\n\n### Tom & Jerry\n"
    out = html(markdown)

    entries =
      markdown
      |> FrontMatter.body_tree()
      |> FrontMatter.toc()

    assert length(entries) == 4

    for entry <- entries do
      assert out =~ ~s(<h#{entry.level} id="#{entry.id}">)
    end
  end
end
