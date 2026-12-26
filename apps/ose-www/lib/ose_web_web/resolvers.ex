defmodule OseWebWeb.Resolvers do
  @moduledoc """
  Absinthe resolvers for the OSE Web API. Thin: every field delegates to a
  bounded-context facade. The Content store and Search page source come from
  the Absinthe context (`:store`, `:page_source`) so tests can inject doubles;
  production uses the configured adapters.
  """

  alias OseWeb.Content
  alias OseWeb.Search

  @doc "Resolves `page(slug:)`."
  @spec page(%{slug: String.t()}, Absinthe.Resolution.t()) :: {:ok, map() | nil}
  def page(%{slug: slug}, %{context: context}) do
    {:ok, present(Content.get_page(slug, store(context)))}
  end

  @doc "Resolves `updates`."
  @spec updates(map(), Absinthe.Resolution.t()) :: {:ok, [map()]}
  def updates(_, %{context: context}) do
    content_store = store(context)
    drafts = show_drafts?(context)
    updates = Content.list_updates(content_store, drafts)
    {:ok, Enum.map(updates, &present/1)}
  end

  @doc "Resolves `search(query:, limit:)`."
  @spec search(%{query: String.t(), limit: integer() | nil}, Absinthe.Resolution.t()) ::
          {:ok, [map()]}
  def search(%{query: query} = args, %{context: context}) do
    limit = Map.get(args, :limit) || 10
    {:ok, Search.search(query, limit, source(context))}
  end

  defp store(%{store: store}), do: store
  defp store(_), do: Content.store()

  defp source(%{page_source: source}), do: source
  defp source(_), do: Search.default_source()

  defp show_drafts?(%{show_drafts?: flag}) when is_boolean(flag), do: flag
  defp show_drafts?(_), do: Content.show_drafts?()

  defp present(nil), do: nil

  defp present(page) do
    %{
      slug: page.slug,
      title: page.title,
      html: page.html,
      headings: page.headings,
      date: page.date && DateTime.to_iso8601(page.date),
      summary: page.summary,
      tags: page.tags
    }
  end
end
