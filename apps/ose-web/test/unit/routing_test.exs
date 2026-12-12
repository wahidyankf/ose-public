defmodule OseWebWeb.RoutingTest do
  @moduledoc """
  Unit proof for routing: the trailing-slash redirect plug, the canonical link builder, and the 404 page inside the site layout. In-process only.
  """

  use ExUnit.Case, async: true

  import Plug.Conn
  import Plug.Test

  alias OseWebWeb.Canonical
  alias OseWebWeb.TrailingSlash
  alias Phoenix.HTML.Safe

  # @scenario specs/apps/ose/web/behaviours/backend/routing/routing.feature: A trailing slash on a page URL redirects to the bare URL
  test "a trailing slash on a page url redirects to the bare url" do
    conn = conn(:get, "/about/") |> TrailingSlash.call([])

    assert conn.status == 301
    assert get_resp_header(conn, "location") == ["/about"]
    assert conn.halted
  end

  # @scenario specs/apps/ose/web/behaviours/backend/routing/routing.feature: A trailing slash on an update URL redirects to the bare URL
  test "a trailing slash on an update url keeps the query and drops the slash" do
    conn = conn(:get, "/updates/2026-02-08-phase-0/?page=2") |> TrailingSlash.call([])

    assert conn.status == 301
    assert get_resp_header(conn, "location") == ["/updates/2026-02-08-phase-0?page=2"]
  end

  test "the plug initialises with its options unchanged" do
    assert TrailingSlash.init([]) == []
  end

  test "bare urls and the root pass through untouched" do
    refute conn(:get, "/about") |> TrailingSlash.call([]) |> Map.get(:halted)
    refute conn(:get, "/") |> TrailingSlash.call([]) |> Map.get(:halted)
    refute conn(:post, "/about/") |> TrailingSlash.call([]) |> Map.get(:halted)
  end

  # @scenario specs/apps/ose/web/behaviours/backend/routing/routing.feature: The canonical link names the bare URL of the page
  test "the canonical link is the site origin plus the bare path" do
    assert Canonical.url("https://www.oseplatform.com", "/about") ==
             "https://www.oseplatform.com/about"

    assert Canonical.url("https://www.oseplatform.com", "/") == "https://www.oseplatform.com/"
  end

  # @scenario specs/apps/ose/web/behaviours/backend/routing/routing.feature: An unknown page renders the message inside the site layout
  test "the 404 page renders inside the site navigation" do
    html =
      OseWebWeb.ErrorHTML.render("404.html", %{})
      |> Safe.to_iodata()
      |> IO.iodata_to_binary()

    assert html =~ "Not Found"
    assert html =~ ~s(<nav aria-label="Main navigation">)
    assert html =~ "OSE Platform"
  end
end
