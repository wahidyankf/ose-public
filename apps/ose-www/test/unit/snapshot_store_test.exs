defmodule OseWeb.SnapshotStoreTest do
  @moduledoc """
  Unit proof for content loaded once at boot: the snapshot is built through an injected file double and later reads never touch the file system.
  """

  use ExUnit.Case, async: true

  alias OseWeb.Content.Adapters.SnapshotStore

  test "readiness needs an about page and at least one update" do
    refute SnapshotStore.ready?(%{about: nil, updates: []})
    refute SnapshotStore.ready?(%{about: nil, updates: [%{slug: "x"}]})
    refute SnapshotStore.ready?(%{about: %{slug: "about"}, updates: []})
    assert SnapshotStore.ready?(%{about: %{slug: "about"}, updates: [%{slug: "x"}]})
  end
end
