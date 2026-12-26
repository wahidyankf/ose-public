defmodule OseWeb.Search.Domain.Query do
  @moduledoc """
  Query execution over pre-shaped search entries: case-insensitive substring
  matching across title, summary, and text, with excerpts and a limit. Pure:
  the caller supplies the entries and the query.
  """

  @type entry :: %{
          title: String.t(),
          slug: String.t(),
          summary: String.t() | nil,
          text: String.t()
        }
  @type result :: %{title: String.t(), slug: String.t(), excerpt: String.t()}

  @doc "Entries matching `query`, at most 10, in listing order."
  @spec run([entry()], String.t()) :: [result()]
  def run(entries, query), do: run(entries, query, 10)

  @doc "Entries matching `query`, at most `limit`, in listing order."
  @spec run([entry()], String.t(), pos_integer()) :: [result()]
  def run(entries, query, limit) do
    needle =
      query
      |> String.trim()
      |> String.downcase()

    entries
    |> Enum.filter(&matches?(&1, needle))
    |> Enum.map(&to_result/1)
    |> Enum.take(limit)
  end

  defp matches?(_, ""), do: false

  defp matches?(entry, needle) do
    [entry.title, entry.summary, entry.text]
    |> Enum.reject(&is_nil/1)
    |> Enum.join(" ")
    |> String.downcase()
    |> String.contains?(needle)
  end

  defp to_result(entry) do
    %{title: entry.title, slug: entry.slug, excerpt: excerpt(entry)}
  end

  defp excerpt(%{summary: summary}) when is_binary(summary) and summary != "" do
    String.slice(summary, 0, 160)
  end

  defp excerpt(%{text: text}), do: String.slice(text, 0, 160)
end
