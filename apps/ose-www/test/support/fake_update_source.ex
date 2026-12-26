defmodule OseWeb.Test.FakeUpdateSource do
  @moduledoc """
  The in-memory update-source double for SiteMeta unit proof: plain feed
  entries shaped like the production adapter's output.
  """

  @behaviour OseWeb.SiteMeta.Ports.PageSource

  @doc "A source over the published fixture updates."
  @spec new() :: OseWeb.SiteMeta.Ports.PageSource.handle()
  def new, do: handle()

  @doc "A source over the published fixture updates."
  @spec handle() :: OseWeb.SiteMeta.Ports.PageSource.handle()
  def handle do
    %{
      adapter: __MODULE__,
      pages: [
        %{
          title: "Phase 0 End",
          slug: "2026-02-08-phase-0",
          date: ~U[2026-02-08 00:00:00Z],
          description:
            "Phase zero closes the compliance bootcamp with a working foundation: shared tooling, a governed repository layout, and the first end-to-end checks that every later phase builds on."
        },
        %{
          title: "Phase 2 End",
          slug: "2026-02-06-phase-2",
          date: ~U[2026-02-06 00:00:00Z],
          description: "Phase two closes with the enterprise search milestone."
        },
        %{
          title: "Phase 1 End",
          slug: "2026-02-04-phase-1",
          date: ~U[2026-02-04 00:00:00Z],
          description: "Phase one closes with the content pipeline."
        }
      ]
    }
  end

  @impl OseWeb.SiteMeta.Ports.PageSource
  def all_updates(%{pages: pages}), do: pages
end
