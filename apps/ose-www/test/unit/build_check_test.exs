defmodule OseWeb.BuildCheckTest do
  @moduledoc """
  Unit proof for the checks the build makes over the content it compiles: the directory must exist, and every page the
  directory names must be a page of the snapshot. The file list and the snapshot are values here, so no disk is read.
  """

  use ExUnit.Case, async: true

  alias OseWeb.Content.Adapters.BuildCheck

  @files [
    "about.md",
    "updates/2026-02-04-phase-1.md",
    "updates/2026-02-06-phase-2.md",
    "updates/_index.md",
    "notes.md"
  ]

  defp page(slug), do: %{slug: slug}

  test "the expected pages are about.md and each update file, without section index files" do
    assert BuildCheck.expected_slugs(@files) == [
             "about",
             "2026-02-04-phase-1",
             "2026-02-06-phase-2"
           ]
  end

  test "a file that is not a page of the directory expects nothing" do
    assert BuildCheck.expected_slugs([
             "updates/nested/x.md",
             "updates/notes.txt",
             "other/about.md"
           ]) == []
  end

  test "a snapshot that holds every expected page verifies" do
    snapshot = %{
      about: page("about"),
      updates: [page("2026-02-04-phase-1"), page("2026-02-06-phase-2")]
    }

    assert BuildCheck.verify(@files, snapshot) == :ok
  end

  test "a missing about page is reported by its slug" do
    snapshot = %{about: nil, updates: [page("2026-02-04-phase-1"), page("2026-02-06-phase-2")]}

    assert BuildCheck.verify(@files, snapshot) == {:error, ["about"]}
  end

  test "an update the snapshot dropped is reported by its slug" do
    snapshot = %{about: page("about"), updates: [page("2026-02-04-phase-1")]}

    assert BuildCheck.verify(@files, snapshot) == {:error, ["2026-02-06-phase-2"]}
  end

  test "an empty directory verifies against an empty snapshot" do
    assert BuildCheck.verify([], %{about: nil, updates: []}) == :ok
  end

  test "a missing content directory is an error, and a present one is not" do
    assert BuildCheck.require_dir(true) == :ok
    assert BuildCheck.require_dir(false) == {:error, :missing}
  end
end
