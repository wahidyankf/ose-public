defmodule OseWeb.Test.ContentDir do
  @moduledoc """
  Builds isolated markdown content directories for integration proof: real
  files under a temporary root, cleaned deterministically. Only integration
  tests may use this module.
  """

  @about """
  ---
  title: "About OSE Platform"
  summary: "Learn about the Open Sharia Enterprise Platform - an open-source (MIT) Sharia-compliant enterprise solutions platform"
  ---
  # About OSE Platform
  ## Mission
  Build open enterprise software.
  ## Principles
  Open source first.
  ## Backend Languages: F# → Java → Rust → F#
  Typed services.
  ## What's Next
  More soon.
  """

  @phase0 """
  ---
  title: "Phase 0 End"
  date: 2026-02-08T00:00:00Z
  summary: "Phase zero closes the compliance bootcamp with a working foundation: shared tooling, a governed repository layout, and the first end-to-end checks that every later phase builds on."
  tags: ["phase", "compliance"]
  ---
  # Phase 0 End
  The compliance bootcamp ends.
  """

  @phase2 """
  ---
  title: "Phase 2 End"
  date: 2026-02-06T00:00:00Z
  summary: "Phase two closes with the enterprise search milestone."
  tags: ["phase", "enterprise"]
  ---
  # Phase 2 End
  Enterprise search ships.
  """

  @phase1 """
  ---
  title: "Phase 1 End"
  date: 2026-02-04T00:00:00Z
  summary: "Phase one closes with the content pipeline."
  tags: ["phase", "content"]
  ---
  # Phase 1 End
  The content pipeline ships.
  """

  @draft """
  ---
  title: "Draft Post"
  date: 2026-02-09T00:00:00Z
  summary: "An unpublished draft."
  tags: ["draft"]
  draft: true
  ---
  # Draft Post
  Unpublished.
  """

  @doc "Writes the standard fixture tree under a fresh tmp dir; returns the dir."
  @spec write() :: Path.t()
  def write do
    dir = Path.join(System.tmp_dir!(), "ose-www-content-#{:erlang.unique_integer([:positive])}")

    dir
    |> Path.join("updates")
    |> File.mkdir_p!()

    dir
    |> Path.join("about.md")
    |> File.write!(@about)

    dir
    |> Path.join("updates/2026-02-08-phase-0.md")
    |> File.write!(@phase0)

    dir
    |> Path.join("updates/2026-02-06-phase-2.md")
    |> File.write!(@phase2)

    dir
    |> Path.join("updates/2026-02-04-phase-1.md")
    |> File.write!(@phase1)

    dir
    |> Path.join("updates/2026-02-09-draft.md")
    |> File.write!(@draft)

    dir
  end

  @doc "Removes a directory this module created."
  @spec remove(Path.t()) :: :ok
  def remove(dir) do
    _ = File.rm_rf!(dir)
    :ok
  end
end
