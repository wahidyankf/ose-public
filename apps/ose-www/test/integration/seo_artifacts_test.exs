defmodule OseWebWeb.SeoArtifactsIntegrationTest do
  @moduledoc """
  Integration proof for the SEO artifacts that no scenario drives: the loaded snapshot is available to them. The sitemap,
  robots, and feed scenarios run through ExBdd in behaviour_scenarios_test.exs.
  """

  use ExUnit.Case, async: false

  alias OseWeb.Content.Adapters.SnapshotStore

  test "snapshot is available to the seo artifacts" do
    assert SnapshotStore.ready?(SnapshotStore.current())
  end
end
