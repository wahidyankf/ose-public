defmodule OseWeb.Content.Ports.Store do
  @moduledoc """
  The store of content pages: update posts under `updates/` and top-level pages
  such as `about`. Every callback takes the store's handle first: a map whose
  `:adapter` key names the implementing module, so the facade dispatches through
  the functions below without knowing which store is active.

  Semantics every implementation keeps:

    * `list_updates/1` returns update pages only, newest first, drafts included;
      the facade applies draft gating.
    * `get_page/2` returns any page by slug (top-level or update), or nil.
  """

  alias OseWeb.Content.Domain.Page

  @type handle :: %{required(:adapter) => module(), optional(atom()) => term()}

  @callback list_updates(handle()) :: [Page.t()]
  @callback get_page(handle(), String.t()) :: Page.t() | nil

  @spec list_updates(handle()) :: [Page.t()]
  def list_updates(store), do: store.adapter.list_updates(store)

  @spec get_page(handle(), String.t()) :: Page.t() | nil
  def get_page(store, slug), do: store.adapter.get_page(store, slug)
end
