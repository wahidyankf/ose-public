defmodule OseWeb.SiteMetaIntegrationTest do
  @moduledoc """
  Integration proof for the feed and sitemap responses over HTTP. The feed and SEO scenarios run through ExBdd in
  behaviour_scenarios_test.exs, over the fixture content directory that OseWeb.Test.DiskContent installs.
  """

  use ExUnit.Case, async: false

  import Phoenix.ConnTest

  alias OseWeb.Test.DiskContent

  @endpoint OseWebWeb.Endpoint

  setup do
    DiskContent.install()
    :ok
  end

  test "sitemap is served as application/xml over http" do
    conn = get(build_conn(), "/sitemap.xml")

    assert conn.status == 200
    assert Plug.Conn.get_resp_header(conn, "content-type") == ["application/xml; charset=utf-8"]
  end
end
