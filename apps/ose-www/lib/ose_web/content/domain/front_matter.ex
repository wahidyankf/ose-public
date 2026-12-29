defmodule OseWeb.Content.Domain.FrontMatter do
  @moduledoc """
  Splits a markdown document into its YAML front-matter map and body, and renders
  body helpers (HTML, heading ids, excerpt). Pure: the caller supplies the text.
  """

  alias OseWeb.Content.Domain.RawHtml

  # Earmark reads a run of `#` at the end of an ATX heading as a closing sequence
  # even when no space precedes it, so `F#` would lose its hash. CommonMark only
  # treats a run after a space as closing. Such a run is swapped for this
  # private-use placeholder before rendering and restored in the rendered output.
  @hash_placeholder <<0xE000::utf8>>
  @atx_closing_run ~r/^( {0,3}\#{1,6}[ \t]+.*[^\s#])(#+)[ \t]*$/
  @fence_open ~r/^ {0,3}(`{3,}|~{3,})/
  @heading ~r/<h([1-6])>(.*?)<\/h\1>/s

  @doc """
  Parses `---`-delimited front-matter. Returns `{:ok, meta, body}` with `meta` a
  string-keyed map, or `{:error, :no_front_matter}` when the document has none.
  """
  @spec parse(String.t()) :: {:ok, map(), String.t()} | {:error, :no_front_matter}
  def parse("---" <> rest) do
    case String.split(rest, ~r/\r?\n---\r?\n/, parts: 2) do
      [raw_meta, body] ->
        case YamlElixir.read_from_string(raw_meta) do
          {:ok, meta} when is_map(meta) -> {:ok, meta, body}
          _ -> {:error, :no_front_matter}
        end

      _ ->
        {:error, :no_front_matter}
    end
  end

  def parse(_), do: {:error, :no_front_matter}

  @doc """
  Renders markdown body to HTML with the reference site's typography (no smart
  quotes or dashes) and an id on every heading.
  """
  @spec render_html(String.t()) :: String.t()
  def render_html(body) do
    html =
      case body
           |> protect_closing_runs()
           |> Earmark.as_html(%Earmark.Options{smartypants: false}) do
        {_, html, _} -> html
      end

    html
    |> String.replace(@hash_placeholder, "#")
    |> add_heading_ids()
  end

  @heading_tags ~w(h1 h2 h3 h4 h5 h6)
  @literal_tags ~w(code pre)

  @typedoc "A node of the body tree: text, or an element with its attributes and children."
  @type body_node ::
          String.t()
          | %{tag: String.t(), attrs: [{String.t(), String.t()}], children: [body_node()]}

  @doc """
  Parses the markdown body into a tree of text and elements, which the page renders through HEEx. Each heading has
  the id that `render_html/1` gives it, and a comment is dropped.
  """
  @spec body_tree(String.t()) :: [body_node()]
  def body_tree(body) do
    {_, ast, _} =
      body
      |> protect_closing_runs()
      |> Earmark.as_ast(%Earmark.Options{smartypants: false})

    {nodes, _} =
      ast
      |> Enum.flat_map(&to_tree/1)
      |> Enum.map_reduce(%{}, &number_heading/2)

    nodes
  end

  # Code and preformatted text written in markdown are literal: Earmark escapes them, so their text is shown as written.
  # A raw HTML node is one Earmark marks verbatim; its inner lines are joined and read once as HTML. Any other text is
  # prose: its character references decode once, and its angle brackets stay text.
  defp to_tree(node, literal \\ false)

  defp to_tree(text, true) when is_binary(text), do: [restore(text)]

  defp to_tree(text, false) when is_binary(text) do
    decoded =
      text
      |> restore()
      |> RawHtml.decode()

    [decoded]
  end

  defp to_tree({tag, attrs, children, meta}, literal) when is_binary(tag) do
    if verbatim?(meta) and Enum.all?(children, &is_binary/1) do
      raw = Enum.map_join(children, "\n", &restore/1)
      [%{tag: tag, attrs: RawHtml.decode_attributes(attrs), children: RawHtml.nodes(raw)}]
    else
      literal? = literal or tag in @literal_tags
      children = Enum.flat_map(children, &to_tree(&1, literal?))
      [%{tag: tag, attrs: RawHtml.decode_attributes(attrs), children: children}]
    end
  end

  defp to_tree(_, _), do: []

  defp restore(text), do: String.replace(text, @hash_placeholder, "#")

  defp verbatim?(%{verbatim: true}), do: true
  defp verbatim?(_), do: false

  defp number_heading(text, seen) when is_binary(text), do: {text, seen}

  defp number_heading(%{tag: tag, children: children} = node, seen) when tag in @heading_tags do
    if List.keymember?(node.attrs, "id", 0) do
      {node, seen}
    else
      {id, seen} = unique_id(anchor(plain_text(children)), seen)
      {%{node | attrs: [{"id", id} | node.attrs]}, seen}
    end
  end

  defp number_heading(%{children: children} = node, seen) do
    {children, seen} = Enum.map_reduce(children, seen, &number_heading/2)
    {%{node | children: children}, seen}
  end

  defp plain_text(nodes) do
    Enum.map_join(nodes, fn
      text when is_binary(text) -> text
      %{children: children} -> plain_text(children)
    end)
  end

  @doc "Gives every h1 to h6 element an id derived from its text, unique within the document."
  @spec add_heading_ids(String.t()) :: String.t()
  def add_heading_ids(html) do
    {pieces, _} =
      html
      |> then(&Regex.split(@heading, &1, include_captures: true))
      |> Enum.map_reduce(%{}, &identify_heading/2)

    Enum.join(pieces)
  end

  defp identify_heading(piece, seen) do
    case Regex.run(@heading, piece) do
      [_, level, inner] ->
        {id, seen} = unique_id(anchor(text_of(inner)), seen)
        inner = String.trim(inner)
        {~s(<h#{level} id="#{id}">#{inner}</h#{level}>), seen}

      nil ->
        {piece, seen}
    end
  end

  # The anchor rule of GitHub and of the reference site's slugger: lowercase, drop
  # every character that is not a letter, digit, mark, underscore, hyphen, or space,
  # then turn each space into a hyphen.
  defp anchor(text) do
    text
    |> String.downcase()
    |> String.replace(~r/[^\p{L}\p{N}\p{M}_\- ]/u, "")
    |> String.replace(" ", "-")
  end

  # A repeated anchor gets the next free "-n" suffix, as the reference site does.
  defp unique_id(base, seen) do
    case Map.fetch(seen, base) do
      :error -> {base, Map.put(seen, base, 0)}
      {:ok, count} -> next_free(base, count, seen)
    end
  end

  defp next_free(base, count, seen) do
    candidate = "#{base}-#{count + 1}"

    if Map.has_key?(seen, candidate) do
      next_free(base, count + 1, seen)
    else
      {candidate,
       seen
       |> Map.put(base, count + 1)
       |> Map.put(candidate, 0)}
    end
  end

  defp text_of(inner) do
    inner
    |> String.replace(~r/<[^>]*>/, "")
    |> String.replace("&lt;", "<")
    |> String.replace("&gt;", ">")
    |> String.replace("&quot;", "\"")
    |> String.replace("&#39;", "'")
    |> String.replace("&amp;", "&")
  end

  # Fence-aware: a line inside a fenced code block is never a heading.
  defp protect_closing_runs(body) do
    body
    |> String.split("\n")
    |> Enum.map_reduce(nil, &protect_line/2)
    |> elem(0)
    |> Enum.join("\n")
  end

  defp protect_line(line, nil) do
    case Regex.run(@fence_open, line) do
      [_, fence] -> {line, fence}
      nil -> {protect_heading(line), nil}
    end
  end

  defp protect_line(line, fence) do
    trimmed = String.trim(line)

    closes? =
      trimmed != "" and String.length(trimmed) >= String.length(fence) and
        String.replace(trimmed, String.first(fence), "") == ""

    {line, if(closes?, do: nil, else: fence)}
  end

  defp protect_heading(line) do
    case Regex.run(@atx_closing_run, line) do
      [_, head, run] -> head <> String.duplicate(@hash_placeholder, String.length(run))
      nil -> line
    end
  end

  @typedoc "One heading of rendered HTML: its level, its anchor id, and its plain text."
  @type heading :: %{level: 1..6, id: String.t(), text: String.t()}

  @doc "Every heading of the body tree, in document order, with its level, id, and text."
  @spec heading_entries([body_node()]) :: [heading()]
  def heading_entries(nodes) do
    Enum.flat_map(nodes, &heading_entries_in/1)
  end

  defp heading_entries_in(%{tag: tag, attrs: attrs, children: children})
       when tag in @heading_tags do
    {"id", id} = List.keyfind(attrs, "id", 0)
    digits = String.trim_leading(tag, "h")
    level = String.to_integer(digits)
    [%{level: level, id: id, text: plain_text(children)}]
  end

  defp heading_entries_in(%{children: children}),
    do: Enum.flat_map(children, &heading_entries_in/1)

  defp heading_entries_in(_), do: []

  @doc "The plain text of every heading of the body tree, in order."
  @spec heading_texts([body_node()]) :: [String.t()]
  def heading_texts(nodes) do
    nodes
    |> heading_entries()
    |> Enum.map(& &1.text)
  end

  @doc "The table of contents: the second to fourth level headings of the body tree."
  @spec toc([body_node()]) :: [heading()]
  def toc(nodes) do
    nodes
    |> heading_entries()
    |> Enum.filter(&(&1.level in 2..4))
  end

  @doc "Whole minutes to read the body at 200 words a minute, and at least one."
  @spec reading_time(String.t()) :: pos_integer()
  def reading_time(body) do
    words =
      body
      |> String.split(~r/\s+/, trim: true)
      |> length()

    max(1, div(words + 199, 200))
  end
end
