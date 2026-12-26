defmodule OseWeb.RssFeedTest do
  @moduledoc """
  Unit proof for the RSS feed scenarios: channel, items, canonical links, entry
  fields, and the reference feed's content type through the SiteMeta facade over
  an in-memory update source. No files, no environment, no clock.
  """

  use ExUnit.Case, async: true

  alias OseWeb.SiteMeta
  alias OseWeb.SiteMeta.Domain.Feed
  alias OseWeb.Test.FakeUpdateSource
  alias OseWebWeb.SiteMetaController

  @long_summary "Phase zero closes the compliance bootcamp with a working foundation: shared tooling, a governed repository layout, and the first end-to-end checks that every later phase builds on."

  setup do
    {:ok, source: FakeUpdateSource.handle()}
  end

  defp entry_for(xml, title) do
    xml
    |> String.split("<item>")
    |> Enum.find(&String.contains?(&1, "<![CDATA[#{title}]]>"))
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed channel is titled OSE Platform Updates and links to the updates page
  test "feed channel carries the title and the updates link", %{source: source} do
    xml = SiteMeta.feed_xml(source)

    assert xml =~ "<title>OSE Platform Updates</title>"
    assert xml =~ "<link>#{SiteMeta.site_url()}/updates/</link>"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: The feed describes its channel as the reference feed does
  test "feed channel carries the reference description, language, and self link", %{
    source: source
  } do
    xml = SiteMeta.feed_xml(source)

    assert xml =~
             "<description>Updates on the Open Sharia Enterprise Platform development</description>"

    assert xml =~ "<language>en</language>"

    assert xml =~
             ~s(<atom:link href="#{SiteMeta.site_url()}/feed.xml" rel="self" type="application/rss+xml"/>)
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed lists an item for every update
  test "feed lists one item per update", %{source: source} do
    xml = SiteMeta.feed_xml(source)

    count =
      xml
      |> String.split("<item>")
      |> length()
      |> Kernel.-(1)

    assert count == 3
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Every feed link is on the canonical host
  test "every feed link is on the canonical host", %{source: source} do
    xml = SiteMeta.feed_xml(source)

    links =
      ~r/<link>(.*?)<\/link>/
      |> Regex.scan(xml, capture: :all_but_first)
      |> List.flatten()

    assert [_ | _] = links

    for link <- links do
      assert link =~ "www.oseplatform.com"
    end
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: RSS feed entries contain required fields
  test "entries carry title, date, link, and description", %{source: source} do
    entry =
      source
      |> SiteMeta.feed_xml()
      |> entry_for("Phase 2 End")

    assert entry =~ ~r/<pubDate>.+<\/pubDate>/
    assert entry =~ "<link>#{SiteMeta.site_url()}/updates/2026-02-06-phase-2/</link>"
    assert entry =~ ~r/<description>.+<\/description>/
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed item links and guids keep the trailing slash of the reference feed
  test "feed item links and guids keep the reference trailing slash", %{source: source} do
    xml = SiteMeta.feed_xml(source)

    urls =
      ~r/<(link|guid)>(.*?)<\/(link|guid)>/
      |> Regex.scan(xml, capture: :all_but_first)
      |> Enum.map(&Enum.at(&1, 1))

    item_urls = Enum.reject(urls, &(&1 == "#{SiteMeta.site_url()}/updates/"))

    assert length(item_urls) == 6
    for url <- item_urls, do: assert(String.ends_with?(url, "/"))
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed item descriptions carry the full update summary
  test "feed item descriptions carry the full summary", %{source: source} do
    entry =
      source
      |> SiteMeta.feed_xml()
      |> entry_for("Phase 0 End")

    assert entry =~ "<description><![CDATA[#{@long_summary}]]></description>"
    assert String.length(@long_summary) > 160
  end

  test "a feed item without a summary has no description element" do
    xml =
      Feed.build(
        [%{title: "Bare", slug: "bare", date: nil, description: ""}],
        "https://www.oseplatform.com"
      )

    refute xml =~ "<description><!"
    refute entry_for(xml, "Bare") =~ "<pubDate>"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: Feed dates use the reference GMT format
  test "feed dates use the reference GMT format", %{source: source} do
    entry =
      source
      |> SiteMeta.feed_xml()
      |> entry_for("Phase 2 End")

    assert entry =~ "<pubDate>Fri, 06 Feb 2026 00:00:00 GMT</pubDate>"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/rss-feed/rss-feed.feature: The feed is served as application/xml like the reference feed
  test "the feed is served as application/xml" do
    request = Plug.Test.conn(:get, "/feed.xml")
    conn = SiteMetaController.call(request, :feed)

    assert Plug.Conn.get_resp_header(conn, "content-type") == ["application/xml"]
  end
end
