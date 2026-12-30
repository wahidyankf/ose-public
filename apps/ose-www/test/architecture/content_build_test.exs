defmodule OseWeb.ContentBuildArchitectureTest do
  @moduledoc """
  Architecture proof for the content source: the site content is read only while the build compiles. The one module that
  reads a content file is the build-time snapshot, and no production module reads the content directory from the
  environment or names its application setting. A running release therefore reads no content file.
  """

  use ExUnit.Case, async: true

  @root Path.expand("../..", __DIR__)
  @lib Path.join(@root, "lib")
  @builder Path.join(@lib, "ose_web/content/adapters/compiled_snapshot.ex")

  defp production_sources do
    pattern = Path.join(@lib, "**/*.ex")
    for file <- Path.wildcard(pattern), file != @builder, do: file
  end

  test "only the build-time snapshot reads a file" do
    offenders =
      for file <- production_sources(),
          File.read!(file) =~ ~r/File\.read[!]?\(|&File\.read\//,
          do: Path.relative_to(file, @root)

    assert offenders == []
    assert File.read!(@builder) =~ "&File.read/1"
  end

  test "no production module reads the content directory from the environment" do
    offenders =
      for file <- production_sources(),
          File.read!(file) =~ "OSE_WEB_CONTENT_DIR",
          do: Path.relative_to(file, @root)

    assert offenders == []
  end

  test "no production module names the content directory setting except the build-time snapshot" do
    offenders =
      for file <- production_sources(),
          File.read!(file) =~ ~r/:content_dir\b/,
          do: Path.relative_to(file, @root)

    assert offenders == []
  end
end
