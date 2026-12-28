defmodule OseWebWeb.RoutingTest do
  @moduledoc """
  Unit proof for routing helpers that the routing scenarios do not drive: the trailing-slash plug on urls that must pass
  through, and the plug's options. The scenarios run through ExBdd in behaviour_scenarios_test.exs.
  """

  use ExUnit.Case, async: true

  import Plug.Conn, only: [get_resp_header: 2]
  import Plug.Test

  alias OseWebWeb.Canonical
  alias OseWebWeb.TrailingSlash

  test "the plug initialises with its options unchanged" do
    assert TrailingSlash.init([]) == []
  end

  test "bare urls and the root pass through untouched" do
    about_request = conn(:get, "/about")
    refute TrailingSlash.call(about_request, []).halted
    root_request = conn(:get, "/")
    refute TrailingSlash.call(root_request, []).halted
    post_request = conn(:post, "/about/")
    refute TrailingSlash.call(post_request, []).halted
  end

  test "a trailing slash on an update url keeps the query and drops the slash" do
    request = conn(:get, "/updates/2026-02-08-phase-0/?page=2")
    conn = TrailingSlash.call(request, [])

    assert conn.status == 301
    assert get_resp_header(conn, "location") == ["/updates/2026-02-08-phase-0?page=2"]
  end

  test "the canonical link is the site origin plus the bare path" do
    assert Canonical.url("https://www.oseplatform.com", "/about") ==
             "https://www.oseplatform.com/about"

    assert Canonical.url("https://www.oseplatform.com", "/") == "https://www.oseplatform.com/"
  end
end
