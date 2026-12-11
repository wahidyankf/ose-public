defmodule OseWebWeb.StaticAssetsTest do
  @moduledoc """
  Unit proof for what the endpoint serves from priv/static: the names the static plug serves and its options. The plug options are pure data; no file is read.
  """

  use ExUnit.Case, async: true

  alias OseWebWeb.StaticAssets

  # @scenario specs/apps/ose/web/behaviours/backend/static-assets/static-assets.feature: The week-38 update image is served
  test "the update images directory is served from the site root" do
    assert "images" in StaticAssets.only()
    assert Keyword.fetch!(StaticAssets.plug_options(), :at) == "/"
    assert Keyword.fetch!(StaticAssets.plug_options(), :from) == :ose_web
  end

  # @scenario specs/apps/ose/web/behaviours/backend/static-assets/static-assets.feature: The favicon is served
  test "the favicon files are served from the site root" do
    assert "favicon.ico" in StaticAssets.only()
    assert "favicon.png" in StaticAssets.only()
  end

  # @scenario specs/apps/ose/web/behaviours/backend/static-assets/static-assets.feature: The mermaid script is served from the site origin
  test "the js directory with the mermaid script is served from the site origin" do
    assert "js" in StaticAssets.only()

    assert Keyword.fetch!(StaticAssets.plug_options(), :headers) == %{
             "cache-control" => StaticAssets.cache_control()
           }
  end
end
