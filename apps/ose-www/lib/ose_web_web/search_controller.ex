defmodule OseWebWeb.SearchController do
  @moduledoc """
  `GET /api/search?q=`: the JSON matches the header search dialog lists. Thin:
  the query goes through the page search the search page uses, capped at ten
  results, and each result carries the path of its page. A missing or non-text
  query answers an empty list.
  """

  import Phoenix.Controller, only: [json: 2]

  alias OseWebWeb.PageLive

  @limit 10

  @doc false
  @spec init(atom()) :: atom()
  def init(action), do: action

  @doc false
  @spec call(Plug.Conn.t(), atom()) :: Plug.Conn.t()
  def call(conn, :index) do
    json(conn, results(query_param(conn)))
  end

  @doc "The matches for `query` as JSON-ready maps with their page `href`, at most ten, from `source`."
  @spec results(String.t(), OseWeb.Search.source() | nil) :: [map()]
  def results(query, source \\ nil) do
    query
    |> PageLive.search_results(@limit, source)
    |> Enum.map(&Map.put(&1, :href, PageLive.result_path(&1.slug)))
  end

  defp query_param(%{params: %{"q" => query}}) when is_binary(query), do: query
  defp query_param(_conn), do: ""
end
