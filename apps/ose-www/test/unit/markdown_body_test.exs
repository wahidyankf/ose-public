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

  test "a script in the markdown is dropped with its contents" do
    out = html("<script>alert(1)</script>\n")

    refute out =~ "<script"
    refute out =~ "alert(1)"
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
      ~w(a abbr b blockquote cite code dd del details dfn dl dt div em figcaption figure h1 h2 h3 h4 h5 h6 i ins kbd li mark ol p pre q s small span strong sub summary sup table tbody td th thead tr u ul)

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

  test "a raw block's nested elements render as elements, not as source text" do
    out = html("<div><a href=\"/x\">l</a></div>\n")

    assert out =~ ~r/<a href="\/x">l<\/a>/
    refute out =~ "&lt;a"
  end

  test "a comment inside a raw block is dropped" do
    out = html("<div>\n<!-- private note -->\n<p>x</p>\n</div>\n")

    refute out =~ "private note"
    assert out =~ "<p>x</p>"
  end

  test "style and script bodies are dropped, not shown as text" do
    out = html("<style>p{color:red}</style>\n<script>alert(1)</script>\n")

    refute out =~ "color:red"
    refute out =~ "alert(1)"
  end

  test "details, summary, figure, and figcaption keep their elements" do
    out =
      html(
        "<details><summary>s</summary>d</details>\n<figure><figcaption>f</figcaption></figure>\n"
      )

    assert out =~ "<details>"
    assert out =~ "<summary>s</summary>"
    assert out =~ "<figure>"
    assert out =~ "<figcaption>f</figcaption>"
  end

  test "an inline tag inside a paragraph is an element" do
    assert html("a <b>bold</b> text\n") =~ "a &lt;b&gt;bold&lt;/b&gt; text"
  end

  test "an ordered list keeps its start number" do
    assert html("5. first\n6. second\n") =~ ~s(<ol start="5">)
  end

  test "image size and loading attributes are kept" do
    out = html(~s(<img src="/i.png" width="10" height="20" loading="lazy">\n))

    assert out =~ ~s(width="10")
    assert out =~ ~s(height="20")
    assert out =~ ~s(loading="lazy")
  end

  test "an entity in a link address is escaped once" do
    out = html("[x](https://a.com/?a=1&amp;b=2)\n")

    assert out =~ ~s(href="https://a.com/?a=1&amp;b=2")
    refute out =~ "&amp;amp;"
  end

  test "an entity in text is shown once" do
    out = html("Tom &amp; Jerry\n")

    assert out =~ "Tom &amp; Jerry"
    refute out =~ "&amp;amp;"
  end

  test "a custom heading id is kept, and the table of contents links to it" do
    tree = FrontMatter.body_tree("<h2 id=\"custom\">Title</h2>\n")

    entries = FrontMatter.toc(tree)
    assert Enum.map(entries, & &1.id) == ["custom"]
    assert html("<h2 id=\"custom\">Title</h2>\n") =~ ~s(<h2 id="custom">Title</h2>)
  end

  test "angle brackets and entities inside a code span are shown as written" do
    out = html("`<scope>(-<qualifier>)*` and `a &amp; b`\n")

    assert out =~ "&lt;scope&gt;(-&lt;qualifier&gt;)*"
    assert out =~ "a &amp;amp; b"
  end

  test "a multi-line raw list keeps its items inside the list" do
    out = html("<div>\n<ul>\n<li>one</li>\n</ul>\n</div>\n")

    assert out =~ ~r{<ul>\s*<li>one</li>\s*</ul>}
  end

  test "a multi-line raw table keeps its cells inside the table" do
    out =
      html(
        "<table>\n<thead>\n<tr><th>h</th></tr>\n</thead>\n<tbody>\n<tr><td>a</td></tr>\n</tbody>\n</table>\n"
      )

    assert out =~
             ~r{<table>\s*<thead>\s*<tr>\s*<th>h</th>\s*</tr>\s*</thead>\s*<tbody>\s*<tr>\s*<td>a</td>\s*</tr>\s*</tbody>\s*</table>}
  end

  test "a link and a figcaption split over lines keep their text inside" do
    out =
      html(
        "<div>\n<a href=\"/x\">\nlink\n</a>\n</div>\n<figure>\n<figcaption>\nCaption\n</figcaption>\n</figure>\n"
      )

    assert out =~ ~r{<a href="/x">\s*link\s*</a>}
    assert out =~ ~r{<figcaption>\s*Caption\s*</figcaption>}
  end

  test "style and script bodies inside a multi-line block are dropped" do
    out =
      html(
        "<div>\n<style>\np{color:red}\n</style>\n<script>\nalert(1)\n</script>\n<p>x</p>\n</div>\n"
      )

    refute out =~ "color:red"
    refute out =~ "alert(1)"
    assert out =~ "<p>x</p>"
  end

  test "prose that contains angle brackets is shown as written" do
    assert html("Use List<String> here\n") =~ "Use List&lt;String&gt; here"
    assert html("git clone <repo> <dir> now\n") =~ "git clone &lt;repo&gt; &lt;dir&gt; now"

    assert html("Use the <template> element, then read the docs.\n") =~
             "Use the &lt;template&gt; element, then read the docs."

    assert html("If a<b and c>d then stop\n") =~ "If a&lt;b and c&gt;d then stop"
  end

  test "angle brackets in a table cell and in a heading are shown as written" do
    assert html("| Type |\n| --- |\n| Option<T> value |\n") =~ "Option&lt;T&gt; value"
    assert html("## The <repo> layout\n") =~ "The &lt;repo&gt; layout"
  end

  test "prose character references decode once and stay text" do
    out = html("Tom &amp; Jerry &lt;3\n")

    assert out =~ "Tom &amp; Jerry &lt;3"
  end

  test "a raw pre block decodes its references and keeps its inner elements" do
    out = html("<pre>\nA &copy; <b>x</b>\n</pre>\n")

    assert out =~ "A © "
    assert out =~ "<b>x</b>"
  end

  test "fenced code keeps its references and markup literal" do
    out = html("```\nA &copy; <b>\n```\n")

    assert out =~ "A &amp;copy; &lt;b&gt;"
  end
end
