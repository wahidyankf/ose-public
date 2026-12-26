defmodule OseWeb.SiteMeta.Adapters.ContentSource do
  @moduledoc """
  The update source backed by the Content facade: the feed and sitemap observe
  published updates, never drafts. Translates Content pages into plain feed
  entries (the adapter's anti-corruption duty) with stdlib text shaping only.
  The entry's description is the update's full summary, as the reference feed
  published it; an update without a summary falls back to a 160-character
  excerpt of its body text.
  """

  @behaviour OseWeb.SiteMeta.Ports.PageSource

  @impl OseWeb.SiteMeta.Ports.PageSource
  def all_updates(_) do
    updates = OseWeb.Content.list_updates()
    Enum.map(updates, &to_entry/1)
  end

  defp to_entry(page) do
    %{title: page.title, slug: page.slug, date: page.date, description: description_of(page)}
  end

  defp description_of(%{summary: summary}) when is_binary(summary) and summary != "", do: summary

  defp description_of(%{html: html}) when is_binary(html) do
    html
    |> strip_tags()
    |> String.slice(0, 160)
  end

  defp description_of(_), do: ""

  defp strip_tags(html) do
    html
    |> String.replace(~r/<[^>]*>/, " ")
    |> String.replace(~r/\s+/, " ")
    |> String.trim()
  end
end
