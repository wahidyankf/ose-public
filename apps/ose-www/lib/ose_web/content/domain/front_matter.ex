defmodule OseWeb.Content.Domain.FrontMatter do
  @moduledoc """
  Splits a markdown document into its YAML front-matter map and body, and renders
  body helpers (HTML, heading ids, excerpt). Pure: the caller supplies the text.
  """

  # Earmark reads a run of `#` at the end of an ATX heading as a closing sequence
  # even when no space precedes it, so `F#` would lose its hash. CommonMark only
  # treats a run after a space as closing. Such a run is swapped for this
  # private-use placeholder before rendering and restored in the rendered output.
  @hash_placeholder <<0xE000::utf8>>
  @atx_closing_run ~r/^( {0,3}\#{1,6}[ \t]+.*[^\s#])(#+)[ \t]*$/
  @fence_open ~r/^ {0,3}(`{3,}|~{3,})/
  @heading ~r/<h([1-6])>(.*?)<\/h\1>/s
  @heading_entry ~r/<h([1-6]) id="([^"]*)">(.*?)<\/h\1>/s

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

  @doc "Every heading of rendered HTML, in document order."
  @spec heading_entries(String.t()) :: [heading()]
  def heading_entries(html) do
    @heading_entry
    |> Regex.scan(html, capture: :all_but_first)
    |> Enum.map(fn [level, id, inner] ->
      %{level: String.to_integer(level), id: id, text: text_of(inner)}
    end)
  end

  @doc "The plain text of every heading of rendered HTML, in order."
  @spec heading_texts(String.t()) :: [String.t()]
  def heading_texts(html) do
    html
    |> heading_entries()
    |> Enum.map(& &1.text)
  end

  @doc "The table of contents: the second to fourth level headings of rendered HTML."
  @spec toc(String.t()) :: [heading()]
  def toc(html) do
    html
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
