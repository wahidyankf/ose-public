defmodule OseWeb.SiteMeta.Ports.PageSource do
  @moduledoc """
  The source of feed entries the feed and sitemap render. Each entry is a
  plain map with `:title`, `:slug`, `:date` (or nil), and `:description`. The
  production adapter translates Content updates through the Content facade.
  """

  @type handle :: %{required(:adapter) => module(), optional(atom()) => term()}

  @type entry :: %{
          title: String.t(),
          slug: String.t(),
          date: DateTime.t() | nil,
          description: String.t()
        }

  @callback all_updates(handle()) :: [entry()]

  @spec all_updates(handle()) :: [entry()]
  def all_updates(source), do: source.adapter.all_updates(source)
end
