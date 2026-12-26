defmodule OseWeb.Search do
  @moduledoc """
  The Search bounded context: full-text search over published pages.

  This module is the context's application-service facade. Every GraphQL
  resolver and LiveView calls only this module. The page source comes from
  application configuration under `config :ose_web, OseWeb.Search`, so a test
  can supply an in-memory double.
  """

  # One boundary per bounded context: the facade and its adapters share it.
  # Search observes Content only through the Content facade (the sibling dep);
  # sibling internals stay unreachable.
  use Boundary,
    top_level?: true,
    type: :strict,
    deps: [OseWeb.Content, OseWeb.Search.Domain, OseWeb.Search.Ports],
    exports: [{OseWeb.Search.Domain, []}, {OseWeb.Search.Ports, []}]

  alias OseWeb.Search.Domain.Query
  alias OseWeb.Search.Ports.PageSource

  @typedoc "One search hit: its title, slug, and excerpt."
  @type result :: Query.result()

  @typedoc "A handle over the page source the search runs over."
  @type source :: PageSource.handle()

  @doc "The configured adapter for the Search page-source port."
  @spec adapter() :: module()
  def adapter do
    :ose_web
    |> Application.fetch_env!(__MODULE__)
    |> Keyword.fetch!(:page_source)
  end

  @doc "A page-source handle over the configured adapter."
  @spec default_source() :: source()
  def default_source, do: %{adapter: adapter()}

  @doc "Pages matching `query`, at most `limit`, in listing order."
  @spec search(String.t(), pos_integer(), source()) :: [result()]
  def search(query, limit \\ 10, source \\ default_source()) do
    source
    |> PageSource.all_pages()
    |> Query.run(query, limit)
  end
end
