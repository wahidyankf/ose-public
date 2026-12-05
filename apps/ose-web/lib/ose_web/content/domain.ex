defmodule OseWeb.Content.Domain do
  @moduledoc """
  The Content domain: pages parsed from markdown, their metadata, and the pure
  rules for listings. No files, no environment, no clock, no network.
  """

  # Top-level so the boundary may list the third-party text libraries it
  # parses with; strict boundaries otherwise admit stdlib calls only.
  use Boundary, top_level?: true, type: :strict, deps: [Earmark, YamlElixir], exports: :all
end
