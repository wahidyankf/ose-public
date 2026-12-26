defmodule OseWeb.SnapshotStoreTest do
  @moduledoc """
  Unit proof for content loaded once at boot: the snapshot is built through an injected file double and later reads never touch the file system.
  """

  use ExUnit.Case, async: true

  alias OseWeb.Content.Adapters.FileStore
  alias OseWeb.Content.Adapters.SnapshotStore
  alias OseWeb.Test.FakeFileSystem

  @about "---\ntitle: About\n---\n# About\n"
  @phase1 "---\ntitle: Phase 1 End\ndate: 2026-02-04T00:00:00Z\n---\n# Phase 1 End\n"

  # @scenario specs/apps/ose/www/behaviours/backend/content/content-retrieval.feature: Content loaded at boot is served without re-reading the content directory
  test "loaded content is served without reading the directory again" do
    counter = :counters.new(1, [])

    base =
      FakeFileSystem.io(%{"/c/about.md" => @about, "/c/updates/2026-02-04-phase-1.md" => @phase1})

    io = %{base | read: fn path -> :counters.add(counter, 1, 1) && base.read.(path) end}
    store = FileStore.new("/c", io)
    snapshot = SnapshotStore.build(store)
    reads_at_boot = :counters.get(counter, 1)

    handle = SnapshotStore.handle(snapshot)
    assert %{title: "About"} = SnapshotStore.get_page(handle, "about")
    assert [%{slug: "2026-02-04-phase-1"}] = SnapshotStore.list_updates(handle)

    assert reads_at_boot > 0
    assert :counters.get(counter, 1) == reads_at_boot
  end

  test "readiness needs an about page and at least one update" do
    refute SnapshotStore.ready?(%{about: nil, updates: []})
    refute SnapshotStore.ready?(%{about: nil, updates: [%{slug: "x"}]})
    refute SnapshotStore.ready?(%{about: %{slug: "about"}, updates: []})
    assert SnapshotStore.ready?(%{about: %{slug: "about"}, updates: [%{slug: "x"}]})
  end
end
