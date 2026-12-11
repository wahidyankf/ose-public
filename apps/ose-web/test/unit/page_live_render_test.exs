defmodule OseWebWeb.PageLiveRenderTest do
  @moduledoc """
  Unit proof for the About page render: each heading of the page appears once in the rendered markup. The page is rendered in-process from an in-memory page.
  """

  use ExUnit.Case, async: true

  alias OseWeb.Content.Domain.Page
  alias OseWebWeb.PageLive

  defp about_html do
    page = %Page{
      slug: "about",
      title: "About OSE Platform",
      html: ~s(<h1>About OSE Platform</h1><h2 id="mission">Mission</h2><p>Body.</p>),
      headings: ["Mission"]
    }

    %{live_action: :about, page: page, page_title: "About"}
    |> PageLive.render()
    |> Phoenix.HTML.Safe.to_iodata()
    |> IO.iodata_to_binary()
  end

  test "the about page without content says so" do
    html =
      %{live_action: :about, page: nil}
      |> PageLive.render()
      |> Phoenix.HTML.Safe.to_iodata()
      |> IO.iodata_to_binary()

    assert html =~ "Missing content."
  end

  # @scenario specs/apps/ose/web/behaviours/backend/content/content-retrieval.feature: The About page shows each heading once
  test "the about page shows each heading once" do
    html = about_html()

    assert length(Regex.scan(~r/<h2 id="mission">Mission<\/h2>/, html)) == 1
    assert html =~ ~s(<h2 id="mission">Mission</h2>)
  end
end
