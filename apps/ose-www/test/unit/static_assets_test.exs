defmodule OseWeb.StaticAssetsTest do
  @moduledoc """
  Unit proof for the static asset list: the favicon files are served from the site root. The static scenarios run
  through ExBdd in behaviour_scenarios_test.exs.
  """

  use ExUnit.Case, async: true

  alias OseWebWeb.StaticAssets

  test "the favicon files are served from the site root" do
    assert "favicon.ico" in StaticAssets.only()
    assert "favicon.png" in StaticAssets.only()
  end
end
