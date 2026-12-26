defmodule OseWeb.Search.Adapters.ContentSource do
  @moduledoc """
  The page source backed by the Content facade: search observes the about page
  plus published updates, never drafts. Translates Content pages into plain
  search entries (the adapter's anti-corruption duty) with stdlib text shaping
  only.
  """

  @behaviour OseWeb.Search.Ports.PageSource

  @impl OseWeb.Search.Ports.PageSource
  def all_pages(_) do
    pages = OseWeb.Content.searchable_pages()
    Enum.map(pages, &to_entry/1)
  end

  defp to_entry(page) do
    %{title: page.title, slug: page.slug, summary: page.summary, text: text_of(page)}
  end

  defp text_of(page) do
    [page.title, page.summary, Enum.join(page.tags, " "), strip_tags(page.html)]
    |> Enum.reject(&is_nil/1)
    |> Enum.join(" ")
  end

  defp strip_tags(html) when is_binary(html) do
    html
    |> String.replace(~r/<[^>]*>/, " ")
    |> String.replace(~r/\s+/, " ")
    |> String.trim()
  end

  defp strip_tags(_), do: ""
end
