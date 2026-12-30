defmodule OseWeb.CompiledSnapshotStoreTest do
  @moduledoc """
  Unit proof for the snapshot the store serves: the one compiled into the build is ready and names its content directory,
  and a published snapshot replaces it until it is reset. Reads go through the in-memory file system only.
  """

  use ExUnit.Case, async: false

  alias OseWeb.Content.Adapters.CompiledSnapshot
  alias OseWeb.Content.Adapters.FileStore
  alias OseWeb.Content.Adapters.SnapshotStore
  alias OseWeb.Test.FakeFileSystem

  @files %{
    "/c/about.md" => "---\ntitle: About\n---\n# About\n",
    "/c/updates/2026-02-04-phase-1.md" =>
      "---\ntitle: P1\ndate: 2026-02-04T00:00:00Z\n---\n# P1\n"
  }

  setup do
    previous = SnapshotStore.override()

    on_exit(fn ->
      if previous == nil, do: SnapshotStore.reset(), else: SnapshotStore.restore(previous)
    end)

    :ok
  end

  defp store, do: FileStore.new("/c", FakeFileSystem.io(@files))

  test "the compiled snapshot is ready, and its content directory is tracked for recompiles" do
    assert SnapshotStore.ready?(CompiledSnapshot.snapshot())
    assert String.ends_with?(CompiledSnapshot.content_dir(), "priv/content")
    assert CompiledSnapshot.content_dir() in CompiledSnapshot.external_resources()
  end

  test "without a published snapshot the store serves the compiled one" do
    SnapshotStore.reset()

    assert SnapshotStore.override() == nil
    assert SnapshotStore.current() == CompiledSnapshot.snapshot()
  end

  test "a published snapshot serves until it is reset" do
    file_store = store()
    published = SnapshotStore.load!(file_store)

    assert SnapshotStore.current() == published
    assert SnapshotStore.override() == published

    SnapshotStore.reset()
    assert SnapshotStore.current() == CompiledSnapshot.snapshot()
  end

  test "restore publishes the snapshot it is given" do
    file_store = store()
    snapshot = SnapshotStore.build(file_store)

    assert :ok = SnapshotStore.restore(snapshot)
    assert SnapshotStore.current() == snapshot
  end

  test "clear publishes an empty snapshot that reads as not ready" do
    assert :ok = SnapshotStore.clear()

    refute SnapshotStore.ready?(SnapshotStore.current())
    assert SnapshotStore.list_updates(SnapshotStore.new()) == []
    assert SnapshotStore.get_page(SnapshotStore.new(), "about") == nil
  end

  test "a handle over a snapshot finds the about page and an update by slug" do
    handle =
      store()
      |> SnapshotStore.build()
      |> SnapshotStore.handle()

    assert %{title: "About"} = SnapshotStore.get_page(handle, "about")
    assert %{title: "P1"} = SnapshotStore.get_page(handle, "2026-02-04-phase-1")
    assert SnapshotStore.get_page(handle, "missing") == nil
  end
end
