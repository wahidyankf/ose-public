defmodule OseWebWeb.Schema do
  @moduledoc """
  The Absinthe GraphQL schema for the OSE Web API: page lookup, update
  listings, and search. Fields resolve through `OseWebWeb.Resolvers`.
  """

  use Absinthe.Schema

  alias OseWebWeb.Resolvers

  object :page do
    field(:slug, non_null(:string))
    field(:title, non_null(:string))
    field(:html, non_null(:string))
    field(:headings, non_null(list_of(non_null(:string))))
    field(:date, :string)
    field(:summary, :string)
    field(:tags, non_null(list_of(non_null(:string))))
  end

  object :search_result do
    field(:title, non_null(:string))
    field(:slug, non_null(:string))
    field(:excerpt, non_null(:string))
  end

  query do
    @desc "The page with the given slug, or null."
    field :page, :page do
      arg(:slug, non_null(:string))
      resolve(&Resolvers.page/2)
    end

    @desc "Published update posts, newest first."
    field :updates, non_null(list_of(non_null(:page))) do
      resolve(&Resolvers.updates/2)
    end

    @desc "Pages matching the query, at most `limit`."
    field :search, non_null(list_of(non_null(:search_result))) do
      arg(:query, non_null(:string))
      arg(:limit, :integer)
      resolve(&Resolvers.search/2)
    end
  end
end
