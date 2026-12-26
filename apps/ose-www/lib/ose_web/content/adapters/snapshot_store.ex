defmodule OseWeb.Content.Adapters.SnapshotStore do
  @moduledoc """
  The content store that serves a snapshot loaded once at boot. The snapshot
  (the about page plus every update, drafts included) lives in
  `:persistent_term`, so a page view, a listing, or a search never reads the
  content directory again. Readiness reads the same snapshot.

  The boot load goes through a file store handle, so a unit test builds a
  snapshot from an in-memory file system. Files changed on disk after boot
  are not seen until the next release starts.
  """

  @behaviour OseWeb.Content.Ports.Store
  @behaviour OseWeb.Content.Ports.Snapshot

  alias OseWeb.Content.Adapters.FileStore

  @key {__MODULE__, :snapshot}
  @empty %{about: nil, updates: []}

  @type snapshot :: %{
          about: OseWeb.Content.Domain.Page.t() | nil,
          updates: [OseWeb.Content.Domain.Page.t()]
        }

  @impl OseWeb.Content.Ports.Store
  def list_updates(%{snapshot: snapshot}), do: snapshot.updates

  @impl OseWeb.Content.Ports.Store
  def get_page(%{snapshot: snapshot}, "about"), do: snapshot.about
  def get_page(%{snapshot: snapshot}, slug), do: Enum.find(snapshot.updates, &(&1.slug == slug))

  @doc "A handle over the snapshot the running application loaded at boot."
  @spec new() :: OseWeb.Content.Ports.Store.handle()
  def new, do: handle(current())

  @doc "A handle over an explicit snapshot."
  @spec handle(snapshot()) :: OseWeb.Content.Ports.Store.handle()
  def handle(snapshot), do: %{adapter: __MODULE__, snapshot: snapshot}

  @doc "Reads every page the file store holds into a snapshot. Pure apart from the store's reads."
  @spec build(OseWeb.Content.Ports.Store.handle()) :: snapshot()
  def build(file_store) do
    %{about: FileStore.get_page(file_store, "about"), updates: FileStore.list_updates(file_store)}
  end

  @doc "Builds the snapshot from a file store and publishes it as the running content."
  @spec load!(OseWeb.Content.Ports.Store.handle()) :: snapshot()
  def load!(file_store) do
    snapshot = build(file_store)
    :persistent_term.put(@key, snapshot)
    snapshot
  end

  @doc "Loads the configured content directory: the boot entry point."
  @impl OseWeb.Content.Ports.Snapshot
  @spec load_configured() :: snapshot()
  def load_configured, do: load!(FileStore.new())

  @doc "The published snapshot, or an empty one before any load."
  @impl OseWeb.Content.Ports.Snapshot
  @spec current() :: snapshot()
  def current, do: :persistent_term.get(@key, @empty)

  @doc "Publishes an earlier snapshot again."
  @spec restore(snapshot()) :: :ok
  def restore(snapshot), do: :persistent_term.put(@key, snapshot)

  @doc "Removes the published snapshot."
  @spec clear() :: :ok
  def clear do
    :persistent_term.erase(@key)
    :ok
  end

  @doc "True when the snapshot has an about page and at least one update."
  @impl OseWeb.Content.Ports.Snapshot
  @spec ready?(snapshot()) :: boolean()
  def ready?(%{about: about, updates: updates}), do: not is_nil(about) and updates != []
end
