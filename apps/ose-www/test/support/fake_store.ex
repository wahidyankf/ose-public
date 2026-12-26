defmodule OseWeb.Test.FakeStore do
  @moduledoc """
  The in-memory Content store double for unit proof. The handle carries the
  pages; `handle/0` serves the shared fixtures.
  """

  @behaviour OseWeb.Content.Ports.Store

  alias OseWeb.Test.Fixtures

  @doc "A handle over the shared fixture pages."
  @spec new() :: OseWeb.Content.Ports.Store.handle()
  def new, do: handle()

  @doc "A handle over the shared fixture pages."
  @spec handle() :: OseWeb.Content.Ports.Store.handle()
  def handle do
    %{adapter: __MODULE__, pages: pages_by_slug()}
  end

  @doc "A handle over exactly `pages`."
  @spec handle([OseWeb.Content.Domain.Page.t()]) :: OseWeb.Content.Ports.Store.handle()
  def handle(pages) do
    %{adapter: __MODULE__, pages: Map.new(pages, &{&1.slug, &1})}
  end

  @impl OseWeb.Content.Ports.Store
  def list_updates(%{pages: pages}) do
    pages
    |> Map.values()
    |> Enum.filter(& &1.update)
  end

  @impl OseWeb.Content.Ports.Store
  def get_page(%{pages: pages}, slug), do: Map.get(pages, slug)

  defp pages_by_slug do
    Map.new([Fixtures.about() | Fixtures.updates()], &{&1.slug, &1})
  end
end
