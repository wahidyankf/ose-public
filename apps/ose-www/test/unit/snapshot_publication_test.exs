defmodule OseWeb.SnapshotPublicationTest do
  @moduledoc """
  Unit proof for publishing the content snapshot: load, clear, and restore manage the one published snapshot in-process. Process-global state, so this module runs alone.
  """

  use ExUnit.Case, async: false

  alias OseWeb.Content.Adapters.FileStore
  alias OseWeb.Content.Adapters.SnapshotStore
  alias OseWeb.Test.FakeFileSystem

  setup do
    previous = SnapshotStore.current()
    on_exit(fn -> SnapshotStore.restore(previous) end)
    :ok
  end

  test "load publishes the snapshot, clear empties it, and restore publishes it again" do
    files = %{"/c/about.md" => "---\ntitle: About\n---\n# About\n"}

    io = FakeFileSystem.io(files)
    store = FileStore.new("/c", io)
    snapshot = SnapshotStore.load!(store)

    assert snapshot.about.title == "About"
    assert SnapshotStore.current() == snapshot
    assert SnapshotStore.new() == SnapshotStore.handle(snapshot)

    assert :ok = SnapshotStore.clear()
    assert SnapshotStore.current() == %{about: nil, updates: []}

    SnapshotStore.restore(snapshot)
    assert SnapshotStore.current() == snapshot
  end

  test "the content facade reports readiness of the published snapshot" do
    SnapshotStore.restore(%{about: %{slug: "about"}, updates: [%{slug: "x"}]})
    assert OseWeb.Content.snapshot_ready?()
    assert OseWeb.Content.snapshot() == %{about: %{slug: "about"}, updates: [%{slug: "x"}]}

    refute OseWeb.Content.snapshot_ready?(%{about: nil, updates: []})
  end

  test "the readiness action answers from the published snapshot" do
    SnapshotStore.clear()
    request = Plug.Test.conn(:get, "/readyz")
    conn = OseWebWeb.HealthController.call(request, :ready)

    assert conn.status == 503
  end
end
