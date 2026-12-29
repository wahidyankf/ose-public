defmodule OseWeb.PageBodyArchitectureTest do
  @moduledoc """
  Architecture proof for the page view: the body of a content page is rendered through HEEx, so no HTML string is
  passed to a raw render.
  """

  use ExUnit.Case, async: true

  @page_live Path.expand("../../lib/ose_web_web/live/page_live.ex", __DIR__)

  test "the page view renders its body through HEEx, with no raw call" do
    refute File.read!(@page_live) =~ "raw("
  end
end
