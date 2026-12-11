defmodule OseWeb.Content.Domain.FrontMatter do
  @moduledoc """
  Splits a markdown document into its YAML front-matter map and body, and renders
  body helpers (HTML, headings, excerpt). Pure: the caller supplies the text.
  """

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

  @doc "Renders markdown body to HTML."
  @spec render_html(String.t()) :: String.t()
  def render_html(body) do
    case Earmark.as_html(body) do
      {_, html, _} -> add_heading_ids(html)
    end
  end

  @doc "Gives every h1 to h6 element an id derived from its text, so a heading can be linked."
  @spec add_heading_ids(String.t()) :: String.t()
  def add_heading_ids(html) do
    Regex.replace(~r/<h([1-6])>\s*(.*?)\s*<\/h\1>/s, html, fn _whole, level, inner ->
      ~s(<h#{level} id="#{anchor(inner)}">#{inner}</h#{level}>)
    end)
  end

  defp anchor(inner) do
    inner
    |> String.replace(~r/<[^>]*>/, "")
    |> String.downcase()
    |> String.replace(~r/[^a-z0-9]+/, "-")
    |> String.trim("-")
  end

  @doc "Extracts `#`-style heading texts from a markdown body, in order."
  @spec headings(String.t()) :: [String.t()]
  def headings(body) do
    body
    |> String.split("\n")
    |> Enum.flat_map(fn line ->
      case Regex.run(~r/^\s{0,3}\#{1,6}\s+(.+?)\s*$/, line) do
        [_, text] -> [String.trim(text)]
        _ -> []
      end
    end)
  end
end
