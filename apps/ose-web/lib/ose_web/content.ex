defmodule OseWeb.Content do
  @moduledoc """
  The Content bounded context: pages and update posts parsed from markdown, and
  the draft-gating rules for listings.

  This module is the context's application-service facade. Every GraphQL
  resolver, LiveView, and other context calls only this module (never the store
  directly). The store adapter comes from application configuration under
  `config :ose_web, OseWeb.Content`, so a test can supply an in-memory double.
  Draft visibility comes from the `OSE_WEB_SHOW_DRAFTS` environment variable,
  read at call time so tests can set it per case.
  """

  # One boundary per bounded context: the facade and its adapters share it,
  # so adapters implement ports and shape domain values. Sibling boundaries
  # are listed explicitly; their exports are usable once listed.
  use Boundary,
    top_level?: true,
    type: :strict,
    deps: [OseWeb.Content.Domain, OseWeb.Content.Ports],
    exports: [{OseWeb.Content.Domain, []}, {OseWeb.Content.Ports, []}]

  alias OseWeb.Content.Domain.Page
  alias OseWeb.Content.Domain.Policy
  alias OseWeb.Content.Ports.Store

  @doc "The configured adapter for the Content store port."
  @spec adapter() :: module()
  def adapter, do: :ose_web |> Application.fetch_env!(__MODULE__) |> Keyword.fetch!(:store)

  @doc "A store handle over the content the running application serves."
  @spec store() :: Store.handle()
  def store, do: adapter().new()

  @doc "The page with the given slug, or nil."
  @spec get_page(String.t(), Store.handle()) :: Page.t() | nil
  def get_page(slug, store \\ store()), do: Store.get_page(store, slug)

  @doc "Published update posts, newest first. Drafts appear only when shown."
  @spec list_updates(Store.handle(), boolean()) :: [Page.t()]
  def list_updates(store \\ store(), show_drafts? \\ show_drafts?()) do
    store
    |> Store.list_updates()
    |> Enum.filter(&Policy.visible?(&1, show_drafts?))
    |> Policy.newest_first()
  end

  @doc "Pages the search index covers: the about page plus published updates."
  @spec searchable_pages(Store.handle()) :: [Page.t()]
  def searchable_pages(store \\ store()) do
    about = Store.get_page(store, "about")
    List.wrap(about) ++ list_updates(store)
  end

  @doc "The older and newer updates beside `slug` in listing order, as `{older, newer}`."
  @spec neighbours(String.t(), Store.handle(), boolean()) :: {Page.t() | nil, Page.t() | nil}
  def neighbours(slug, store \\ store(), show_drafts? \\ show_drafts?()) do
    store |> list_updates(show_drafts?) |> Policy.neighbours(slug)
  end

  @doc "A date in long form, such as \"February 8, 2026\"; nil for no date."
  @spec long_date(DateTime.t() | nil) :: String.t() | nil
  def long_date(date), do: Page.long_date(date)

  @doc "Loads the configured content directory into the boot snapshot."
  @spec load_snapshot() :: term()
  def load_snapshot, do: OseWeb.Content.Adapters.SnapshotStore.load_configured()

  @doc "The snapshot published at boot."
  @spec snapshot() :: map()
  def snapshot, do: OseWeb.Content.Adapters.SnapshotStore.current()

  @doc "True when the snapshot (the published one by default) has the about page and an update."
  @spec snapshot_ready?(map()) :: boolean()
  def snapshot_ready?(snapshot \\ snapshot()),
    do: OseWeb.Content.Adapters.SnapshotStore.ready?(snapshot)

  @doc "True when the `OSE_WEB_SHOW_DRAFTS` environment variable is `\"true\"`."
  @spec show_drafts?() :: boolean()
  def show_drafts?, do: System.get_env("OSE_WEB_SHOW_DRAFTS") == "true"
end
