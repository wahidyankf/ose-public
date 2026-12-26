defmodule OseWeb.Test.FakePageSource do
  @moduledoc """
  The in-memory page-source double for Search unit proof: plain search
  entries shaped like the production adapter's output.
  """

  @behaviour OseWeb.Search.Ports.PageSource

  @doc "A source over the about entry plus published fixture updates."
  @spec new() :: OseWeb.Search.Ports.PageSource.handle()
  def new, do: handle()

  @doc "A source over the about entry plus published fixture updates."
  @spec handle() :: OseWeb.Search.Ports.PageSource.handle()
  def handle do
    %{adapter: __MODULE__, pages: entries()}
  end

  @doc "A source over exactly `pages`."
  @spec handle([OseWeb.Search.Ports.PageSource.entry()]) ::
          OseWeb.Search.Ports.PageSource.handle()
  def handle(pages) do
    %{adapter: __MODULE__, pages: pages}
  end

  @doc "The fixture entries: about plus two published updates."
  @spec entries() :: [OseWeb.Search.Ports.PageSource.entry()]
  def entries do
    [
      %{
        title: "About OSE Platform",
        slug: "about",
        summary: nil,
        text: "About OSE Platform mission Sharia enterprise"
      },
      %{
        title: "Phase 1 End",
        slug: "2026-02-04-phase-1",
        summary: "Phase one closes with the compliance pipeline.",
        text: "Phase 1 End compliance pipeline"
      },
      %{
        title: "Phase 2 End",
        slug: "2026-02-06-phase-2",
        summary: "Phase two closes with the enterprise search milestone.",
        text: "Phase 2 End enterprise search"
      }
    ]
  end

  @impl OseWeb.Search.Ports.PageSource
  def all_pages(%{pages: pages}), do: pages
end
