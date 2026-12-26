defmodule OseWeb.Search.Domain do
  @moduledoc """
  The Search domain: query normalization and in-memory matching over loaded
  pages. Pure: the caller supplies the pages and the query.
  """

  use Boundary, top_level?: true, type: :strict, deps: [], exports: :all
end
