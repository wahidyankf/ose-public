defmodule OseWeb.SnapshotStoreIntegrationTest do
  @moduledoc """
  Integration proof for content loaded once at boot: a real temporary content directory is read into the snapshot, then changed on disk, and the snapshot keeps serving what was loaded.
  """

  use ExUnit.Case, async: false

  alias OseWeb.Content.Adapters.FileStore
  alias OseWeb.Content.Adapters.SnapshotStore
  alias OseWeb.Test.ContentDir

  setup do
    dir = ContentDir.write()
    previous = SnapshotStore.current()

    on_exit(fn ->
      SnapshotStore.restore(previous)
      ContentDir.remove(dir)
    end)

    {:ok, dir: dir}
  end

  # @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Content loaded at boot is served without re-reading the content directory
  test "a file changed after boot does not change what the snapshot serves", %{dir: dir} do
    store = FileStore.new(dir)
    SnapshotStore.load!(store)
    path = Path.join(dir, "updates/2026-02-04-phase-1.md")
    File.write!(path, "---\ntitle: Changed Title\ndate: 2026-02-04T00:00:00Z\n---\n# Changed\n")

    handle = SnapshotStore.new()

    titles =
      handle
      |> SnapshotStore.list_updates()
      |> Enum.map(& &1.title)

    assert "Phase 1 End" in titles
    refute "Changed Title" in titles
  end
end
