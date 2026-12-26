defmodule OseWeb.SiteMetaIntegrationTest do
  @moduledoc """
  Integration proof for the feed and SEO scenarios: the artifacts served
  over HTTP through the router from a real temporary content directory.
  Isolated local files and environment state only.
  """

  use ExUnit.Case, async: false

  import Phoenix.ConnTest

  alias OseWeb.Content.Adapters.FileStore
  alias OseWeb.Test.ContentDir

  @endpoint OseWebWeb.Endpoint

  setup do
    dir = ContentDir.write()
    System.delete_env("OSE_WEB_CONTENT_DIR")
    System.delete_env("OSE_WEB_SHOW_DRAFTS")
    System.delete_env("OSE_WEB_SITE_URL")
    previous_content = Application.get_env(:ose_web, OseWeb.Content)
    previous_meta = Application.get_env(:ose_web, OseWeb.SiteMeta)
    previous_dir = Application.get_env(:ose_web, :content_dir)

    Application.put_env(
      :ose_web,
      OseWeb.Content,
      Keyword.merge(previous_content || [], store: FileStore)
    )

    Application.put_env(:ose_web, OseWeb.SiteMeta,
      page_source: OseWeb.SiteMeta.Adapters.ContentSource
    )

    Application.put_env(:ose_web, :content_dir, dir)

    on_exit(fn ->
      ContentDir.remove(dir)
      System.delete_env("OSE_WEB_CONTENT_DIR")
      System.delete_env("OSE_WEB_SHOW_DRAFTS")
      System.delete_env("OSE_WEB_SITE_URL")

      if previous_content == nil,
        do: Application.delete_env(:ose_web, OseWeb.Content),
        else: Application.put_env(:ose_web, OseWeb.Content, previous_content)

      if previous_meta == nil,
        do: Application.delete_env(:ose_web, OseWeb.SiteMeta),
        else: Application.put_env(:ose_web, OseWeb.SiteMeta, previous_meta)

      if previous_dir == nil,
        do: Application.delete_env(:ose_web, :content_dir),
        else: Application.put_env(:ose_web, :content_dir, previous_dir)
    end)

    :ok
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed channel is titled OSE Platform Updates and links to the updates page
  test "feed channel carries the title and the updates link over http" do
    conn = get(build_conn(), "/feed.xml")

    assert conn.status == 200
    assert conn.resp_body =~ "<title>OSE Platform Updates</title>"
    assert conn.resp_body =~ "<link>https://www.oseplatform.com/updates/</link>"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: The feed describes its channel as the reference feed does
  test "feed channel describes itself as the reference feed does over http" do
    conn = get(build_conn(), "/feed.xml")

    assert conn.resp_body =~
             "<description>Updates on the Open Sharia Enterprise Platform development</description>"

    assert conn.resp_body =~ "<language>en</language>"

    assert conn.resp_body =~
             ~s(<atom:link href="https://www.oseplatform.com/feed.xml" rel="self" type="application/rss+xml"/>)
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed item links and guids keep the trailing slash of the reference feed
  test "feed item links and guids end with a slash over http" do
    conn = get(build_conn(), "/feed.xml")
    urls = Regex.scan(~r/<(link|guid)>(.*?)<\/\1>/, conn.resp_body, capture: :all_but_first)
    item_urls = for [_, url] <- urls, url != "https://www.oseplatform.com/updates/", do: url

    assert length(item_urls) == 6
    for url <- item_urls, do: assert(String.ends_with?(url, "/"))
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed item descriptions carry the full update summary
  test "phase 0 entry carries the full summary over http" do
    conn = get(build_conn(), "/feed.xml")

    assert conn.resp_body =~
             "<description><![CDATA[Phase zero closes the compliance bootcamp with a working foundation: shared tooling, a governed repository layout, and the first end-to-end checks that every later phase builds on.]]></description>"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed dates use the reference GMT format
  test "phase 2 entry uses the reference GMT date over http" do
    conn = get(build_conn(), "/feed.xml")

    assert conn.resp_body =~ "<pubDate>Fri, 06 Feb 2026 00:00:00 GMT</pubDate>"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: The feed is served as application/xml like the reference feed
  test "feed is served as application/xml over http" do
    conn = get(build_conn(), "/feed.xml")

    assert Plug.Conn.get_resp_header(conn, "content-type") == ["application/xml"]
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed lists an item for every update
  test "feed lists one item per disk update" do
    conn = get(build_conn(), "/feed.xml")

    count =
      conn.resp_body
      |> String.split("<item>")
      |> length()
      |> Kernel.-(1)

    assert count == 3
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Every feed link is on the canonical host
  test "every feed link is on the canonical host over http" do
    conn = get(build_conn(), "/feed.xml")

    links =
      ~r/<link>(.*?)<\/link>/
      |> Regex.scan(conn.resp_body, capture: :all_but_first)
      |> List.flatten()

    assert [_ | _] = links

    for link <- links do
      assert link =~ "www.oseplatform.com"
    end
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: RSS feed entries contain required fields
  test "phase 0 entry carries title, date, link, and description" do
    conn = get(build_conn(), "/feed.xml")
    [_, entry] = String.split(conn.resp_body, "<title><![CDATA[Phase 0 End]]></title>", parts: 2)

    assert entry =~ ~r/<pubDate>.+<\/pubDate>/
    assert entry =~ "<link>https://www.oseplatform.com/updates/2026-02-08-phase-0/</link>"
    assert entry =~ ~r/<description>.+<\/description>/
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Sitemap contains all public pages
  test "sitemap covers landing, about, and disk updates" do
    conn = get(build_conn(), "/sitemap.xml")

    assert conn.status == 200
    assert conn.resp_body =~ "<loc>https://www.oseplatform.com</loc>"
    assert conn.resp_body =~ "<loc>https://www.oseplatform.com/about</loc>"
    assert conn.resp_body =~ "<loc>https://www.oseplatform.com/updates/2026-02-08-phase-0</loc>"

    for [_, url] <- Regex.scan(~r/<loc>(.*?)<\/loc>/, conn.resp_body) do
      assert url =~ "www.oseplatform.com"
    end
  end

  test "sitemap is served as application/xml over http" do
    conn = get(build_conn(), "/sitemap.xml")

    assert conn.status == 200
    assert Plug.Conn.get_resp_header(conn, "content-type") == ["application/xml; charset=utf-8"]
  end

  # @scenario specs/apps/ose/www/behaviours/backend/seo/seo.feature: Robots.txt allows all crawlers
  test "robots allows all agents and references the sitemap" do
    conn = get(build_conn(), "/robots.txt")

    assert conn.status == 200
    assert conn.resp_body =~ "User-agent: *"
    assert conn.resp_body =~ "Sitemap: https://www.oseplatform.com/sitemap.xml"
  end
end
