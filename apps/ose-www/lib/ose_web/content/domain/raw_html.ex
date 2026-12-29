defmodule OseWeb.Content.Domain.RawHtml do
  @moduledoc """
  Reads the HTML that markdown leaves as text into a tree of text and elements, and decodes character references.
  Earmark passes a raw block, and an inline tag it does not parse, through as text. The tree is data: the page renders
  it through HEEx, which escapes every text and attribute value, so the tree cannot add markup to the page. A comment
  is dropped. A raw-text element such as style or script loses its contents with its tag, and an unclosed one drops
  the rest of the text. An element that is never closed closes at the end of its parent.
  """

  @void ~w(area base br col embed hr img input link meta source track wbr)
  @raw_text ~w(iframe noscript object script style template textarea title)
  @names %{
    "amp" => "&",
    "lt" => "<",
    "gt" => ">",
    "quot" => "\"",
    "apos" => "'",
    "nbsp" => <<0xC2, 0xA0>>
  }
  @reference ~r/&(#[0-9]+|#[xX][0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/
  @open ~r/\A<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>]+))?)*)\s*(\/?)>/
  @close ~r/\A<\/([a-zA-Z][a-zA-Z0-9-]*)\s*>/
  @attribute ~r/([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/

  @typedoc "A node: decoded text, or an element with its decoded attributes and its children."
  @type node_t ::
          String.t() | %{tag: String.t(), attrs: [{String.t(), String.t()}], children: [node_t()]}

  @doc "The text with its character references decoded once. A reference it does not know is kept as written."
  @spec decode(String.t()) :: String.t()
  def decode(text),
    do: Regex.replace(@reference, text, fn whole, body -> reference(whole, body) end)

  @doc "The attributes of an element with their values decoded."
  @spec decode_attributes([{String.t(), String.t()}]) :: [{String.t(), String.t()}]
  def decode_attributes(attrs), do: Enum.map(attrs, fn {name, value} -> {name, decode(value)} end)

  @doc "The nodes of a text, in document order. A text with no markup is the decoded text."
  @spec nodes(String.t()) :: [node_t()]
  def nodes(text), do: build(tokens(text))

  defp reference(whole, "#x" <> hex), do: codepoint(whole, hex, 16)
  defp reference(whole, "#X" <> hex), do: codepoint(whole, hex, 16)
  defp reference(whole, "#" <> decimal), do: codepoint(whole, decimal, 10)
  defp reference(whole, name), do: Map.get(@names, name, whole)

  defp codepoint(whole, digits, base) do
    case Integer.parse(digits, base) do
      {value, ""} when value in 1..0x10FFFF and value not in 0xD800..0xDFFF -> <<value::utf8>>
      _ -> whole
    end
  end

  # Tokens are text, an open tag, or a close tag. Comments and raw-text elements produce no token.
  defp tokens(""), do: []

  defp tokens(text) do
    case :binary.match(text, "<") do
      :nomatch -> [{:text, text}]
      {0, _} -> markup(text)
      {at, _} -> [{:text, binary_part(text, 0, at)} | markup(after_match(text, at))]
    end
  end

  defp markup("<!--" <> rest) do
    case :binary.match(rest, "-->") do
      :nomatch -> []
      {at, length} -> tokens(after_match(rest, at + length))
    end
  end

  defp markup("<" <> _ = text) do
    case Regex.run(@close, text) do
      [whole, name] ->
        [{:close, String.downcase(name)} | tokens(after_match(text, byte_size(whole)))]

      nil ->
        open_or_text(text)
    end
  end

  defp open_or_text(text) do
    case Regex.run(@open, text) do
      [whole, name, attrs, slash] -> open(whole, name, attrs, slash, text)
      nil -> [{:text, "<"} | tokens(after_match(text, 1))]
    end
  end

  defp open(whole, name, attrs, slash, text) do
    tag = String.downcase(name)
    rest = after_match(text, byte_size(whole))

    if tag in @raw_text and slash != "/",
      do: skip_raw_text(tag, rest),
      else: [{:open, tag, attributes(attrs), slash == "/"} | tokens(rest)]
  end

  defp skip_raw_text(tag, rest) do
    pattern = Regex.compile!("</" <> tag <> "\\s*>", "i")

    case Regex.run(pattern, rest, return: :index) do
      [{at, length}] -> tokens(after_match(rest, at + length))
      nil -> []
    end
  end

  defp after_match(text, length), do: binary_part(text, length, byte_size(text) - length)

  defp attributes(text) do
    @attribute
    |> Regex.scan(text, capture: :all_but_first)
    |> Enum.map(fn [name | values] -> {String.downcase(name), decode(first_value(values))} end)
  end

  defp first_value(values), do: Enum.find(values, "", &(&1 != ""))

  # The tree is built on a stack of open elements. Each frame is {tag, attributes, children in reverse}, and the
  # bottom frame has no tag: it holds the top-level nodes.
  defp build(tokens) do
    tokens
    |> Enum.reduce([{nil, [], []}], &token/2)
    |> collapse()
  end

  defp token({:text, ""}, stack), do: stack
  defp token({:text, text}, stack), do: put(stack, decode(text))

  defp token({:open, tag, attrs, self_closing}, stack) when tag in @void or self_closing do
    put(stack, %{tag: tag, attrs: attrs, children: []})
  end

  defp token({:open, tag, attrs, false}, stack), do: [{tag, attrs, []} | stack]

  defp token({:close, tag}, stack) do
    if Enum.any?(stack, &match?({^tag, _, _}, &1)), do: close_to(stack, tag), else: stack
  end

  defp close_to([{tag, _, _} | _] = stack, tag), do: close_top(stack)
  defp close_to(stack, tag), do: close_to(close_top(stack), tag)

  defp collapse([{nil, _, children}]), do: Enum.reverse(children)
  defp collapse(stack), do: collapse(close_top(stack))

  defp close_top([{tag, attrs, children}, parent | rest]) do
    [add(parent, %{tag: tag, attrs: attrs, children: Enum.reverse(children)}) | rest]
  end

  defp put([top | rest], child), do: [add(top, child) | rest]

  defp add({tag, attrs, [previous | older]}, text) when is_binary(text) and is_binary(previous),
    do: {tag, attrs, [previous <> text | older]}

  defp add({tag, attrs, children}, child), do: {tag, attrs, [child | children]}
end
