defmodule OseWeb.RawHtmlTest do
  use ExUnit.Case, async: true

  alias OseWeb.Content.Domain.RawHtml

  test "character references decode once; unknown names stay as written" do
    assert RawHtml.decode(
             "A&amp;B &lt;x&gt; &quot;q&quot; &#39;s&#39; &#65;&#x42; &unknown; &#0; &#xD800;"
           ) ==
             "A&B <x> \"q\" 's' AB &unknown; &#0; &#xD800;"
  end

  test "text with no markup is the text itself, decoded" do
    assert RawHtml.nodes("1 < 2 and 3 > 2") == ["1 < 2 and 3 > 2"]
    assert RawHtml.nodes("") == []
  end

  test "tags become elements with their decoded attributes, in document order" do
    assert RawHtml.nodes(~s(a <em title="x &amp; y">b</em> c)) == [
             "a ",
             %{tag: "em", attrs: [{"title", "x & y"}], children: ["b"]},
             " c"
           ]
  end

  test "single-quoted, unquoted, and boolean attributes are read" do
    assert [%{tag: "x", attrs: attrs, children: []}] = RawHtml.nodes("<x a='1' b=2 c>")
    assert attrs == [{"a", "1"}, {"b", "2"}, {"c", ""}]
  end

  test "a void tag and a self-closing tag have no children and consume no close tag" do
    assert RawHtml.nodes("<br><img src=\"/i.png\" />after") == [
             %{tag: "br", attrs: [], children: []},
             %{tag: "img", attrs: [{"src", "/i.png"}], children: []},
             "after"
           ]
  end

  test "comments are dropped, wherever they are" do
    assert RawHtml.nodes("a<!-- note -->b") == ["ab"]
    assert RawHtml.nodes("a<!-- never closed") == ["a"]
  end

  test "raw-text elements lose their contents, and an unclosed one loses the rest" do
    assert RawHtml.nodes("x<style>p{}</style>y") == ["xy"]
    assert RawHtml.nodes("x<script>alert(1)") == ["x"]
  end

  test "unclosed elements close at the end, and stray close tags are ignored" do
    assert RawHtml.nodes("<p>open") == [%{tag: "p", attrs: [], children: ["open"]}]
    assert RawHtml.nodes("a</p>b") == ["ab"]
  end

  test "an element closes its open children, and a close tag closes the nearest match" do
    assert RawHtml.nodes("<div><span>s</div>t") == [
             %{tag: "div", attrs: [], children: [%{tag: "span", attrs: [], children: ["s"]}]},
             "t"
           ]
  end

  test "a lone less-than sign that starts no tag is text" do
    assert RawHtml.nodes("a <3 b <") == ["a <3 b <"]
    assert RawHtml.nodes("<unfinished") == ["<unfinished"]
  end

  test "a self-closing raw-text tag is an empty element, and an uppercase hex reference decodes" do
    assert RawHtml.nodes("<script/>x") == [%{tag: "script", attrs: [], children: []}, "x"]
    assert RawHtml.decode("&#X41;") == "A"
  end

  test "an element closed by an outer tag closes everything opened inside it" do
    assert RawHtml.nodes("<ul><li>a<b>b</ul>c") == [
             %{
               tag: "ul",
               attrs: [],
               children: [
                 %{tag: "li", attrs: [], children: ["a", %{tag: "b", attrs: [], children: ["b"]}]}
               ]
             },
             "c"
           ]
  end

  test "named references in the HTML list decode to their characters" do
    assert RawHtml.decode(
             "&copy; &reg; &trade; &mdash; &ndash; &hellip; &lsquo; &rsquo; &ldquo; &rdquo;"
           ) ==
             "© ® ™ — – … ‘ ’ “ ”"

    assert RawHtml.decode(
             "&bull; &middot; &euro; &deg; &times; &larr; &rarr; &frac12; &unknownname;"
           ) ==
             "• · € ° × ← → ½ &unknownname;"
  end

  test "an unterminated run of tag openers finishes in linear time" do
    task = Task.async(fn -> RawHtml.nodes(String.duplicate("<a ", 8_000)) end)

    assert {:ok, nodes} = Task.yield(task, 1_000) || Task.shutdown(task, :brutal_kill)
    assert is_list(nodes)
  end
end
