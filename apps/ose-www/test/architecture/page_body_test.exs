defmodule OseWeb.PageBodyArchitectureTest do
  @moduledoc """
  Architecture proof for the web layer: no production web module calls a raw render. Content and constant markup are
  rendered through HEEx, which escapes every text and attribute value.
  """

  use ExUnit.Case, async: true

  @web Path.expand("../../lib/ose_web_web", __DIR__)
  @sources Path.join(@web, "**/*.ex")

  test "no production web module calls a raw render" do
    offenders =
      for file <- Path.wildcard(@sources),
          File.read!(file) =~ ~r/\braw\(/,
          do: Path.relative_to(file, @web)

    assert offenders == []
  end
end
