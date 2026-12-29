defmodule OseWeb.AdapterShapingTest do
  @moduledoc """
  Proof for the adapter translation of sparse pages: entries without a
  summary fall back to body text, and entries without a date render without a
  publication date. The Content store is reconfigured to a sparse double; the
  production adapters shape it.
  """

  use ExUnit.Case, async: false

  alias OseWeb.Content.Domain.FrontMatter

  defmodule SparseStore do
    @moduledoc false
    @behaviour OseWeb.Content.Ports.Store

    alias OseWeb.Content.Domain.Page

    @spec new() :: map()
    def new, do: %{adapter: __MODULE__}

    @impl OseWeb.Content.Ports.Store
    def list_updates(_) do
      [
        %Page{
          slug: "bare",
          title: "Bare",
          date: nil,
          summary: nil,
          tags: [],
          draft: false,
          html: "<p>Bare body text.</p>",
          body: FrontMatter.body_tree("Bare body text.\n"),
          headings: [],
          update: true
        },
        %Page{
          slug: "hollow",
          title: "Hollow",
          date: nil,
          summary: nil,
          tags: [],
          draft: false,
          html: nil,
          headings: [],
          update: true
        }
      ]
    end

    @impl OseWeb.Content.Ports.Store
    def get_page(_, _), do: nil
  end

  setup do
    previous_content = Application.get_env(:ose_web, OseWeb.Content)
    previous_search = Application.get_env(:ose_web, OseWeb.Search)
    previous_meta = Application.get_env(:ose_web, OseWeb.SiteMeta)

    Application.put_env(
      :ose_web,
      OseWeb.Content,
      Keyword.merge(previous_content || [], store: SparseStore)
    )

    Application.put_env(:ose_web, OseWeb.Search,
      page_source: OseWeb.Search.Adapters.ContentSource
    )

    Application.put_env(:ose_web, OseWeb.SiteMeta,
      page_source: OseWeb.SiteMeta.Adapters.ContentSource
    )

    on_exit(fn ->
      for {key, value} <- [
            {OseWeb.Content, previous_content},
            {OseWeb.Search, previous_search},
            {OseWeb.SiteMeta, previous_meta}
          ] do
        if value == nil,
          do: Application.delete_env(:ose_web, key),
          else: Application.put_env(:ose_web, key, value)
      end
    end)

    :ok
  end

  test "feed shapes sparse entries without dates or summaries" do
    xml = OseWeb.SiteMeta.feed_xml()

    assert xml =~ "<title><![CDATA[Bare]]></title>"
    assert xml =~ "Bare body text."
  end

  test "sitemap lists sparse entries" do
    assert OseWeb.SiteMeta.sitemap_xml() =~ "/updates/bare"
  end

  test "search finds sparse entries through shaped text" do
    assert [%{slug: "bare", excerpt: excerpt}] = OseWeb.Search.search("bare")

    assert excerpt =~ "Bare body text."
  end
end
