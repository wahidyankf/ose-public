defmodule OseWeb.Content.Adapters.SnapshotStore do
  @moduledoc """
  The content store that serves the snapshot compiled into the build (OseWeb.Content.Adapters.CompiledSnapshot). A page
  view, a listing, or a search reads that snapshot, so no request reads a content file. A test may publish another
  snapshot, built from a file store it names, and put the compiled one back afterwards.
  """

  @behaviour OseWeb.Content.Ports.Store
  @behaviour OseWeb.Content.Ports.Snapshot

  alias OseWeb.Content.Adapters.CompiledSnapshot
  alias OseWeb.Content.Adapters.FileStore

  @key {__MODULE__, :published}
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

  @doc "A handle over the snapshot the running application serves."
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

  @doc "Builds a snapshot from a file store and publishes it in place of the compiled one (tests)."
  @spec load!(OseWeb.Content.Ports.Store.handle()) :: snapshot()
  def load!(file_store) do
    snapshot = build(file_store)
    :ok = restore(snapshot)
    snapshot
  end

  @doc "The snapshot the store serves: a published one when a test put one in place, else the compiled one."
  @impl OseWeb.Content.Ports.Snapshot
  @spec current() :: snapshot()
  def current, do: :persistent_term.get(@key, nil) || CompiledSnapshot.snapshot()

  @doc "The published snapshot, or nil when the compiled one serves."
  @spec override() :: snapshot() | nil
  def override, do: :persistent_term.get(@key, nil)

  @doc "Publishes a snapshot in place of the one that serves."
  @spec restore(snapshot()) :: :ok
  def restore(snapshot), do: :persistent_term.put(@key, snapshot)

  @doc "Puts the compiled snapshot back in place of any published one."
  @spec reset() :: :ok
  def reset do
    _ = :persistent_term.erase(@key)
    :ok
  end

  @doc "Publishes an empty snapshot, so the store reads as not ready."
  @spec clear() :: :ok
  def clear, do: restore(@empty)

  @doc "True when the snapshot has an about page and at least one update."
  @impl OseWeb.Content.Ports.Snapshot
  @spec ready?(snapshot()) :: boolean()
  def ready?(%{about: about, updates: updates}), do: not is_nil(about) and updates != []
end
