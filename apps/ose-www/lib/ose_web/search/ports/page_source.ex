defmodule OseWeb.Search.Ports.PageSource do
  @moduledoc """
  The source of search entries a query runs over. Each entry is a plain map
  with `:title`, `:slug`, `:summary` (or nil), and pre-shaped `:text`. The
  production adapter translates Content pages through the Content facade, so
  search always observes published content.
  """

  @type handle :: %{required(:adapter) => module(), optional(atom()) => term()}
  @type entry :: %{
          title: String.t(),
          slug: String.t(),
          summary: String.t() | nil,
          text: String.t()
        }

  @callback all_pages(handle()) :: [entry()]

  @spec all_pages(handle()) :: [entry()]
  def all_pages(source), do: source.adapter.all_pages(source)
end
