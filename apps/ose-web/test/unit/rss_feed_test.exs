defmodule OseWeb.RssFeedTest do
  @moduledoc """
  Unit proof for the RSS feed scenarios: channel, items, canonical links, and
  entry fields through the SiteMeta facade over an in-memory update source. No
  files, no environment, no clock.
  """

  use ExUnit.Case, async: true

  alias OseWeb.SiteMeta
  alias OseWeb.Test.FakeUpdateSource

  setup do
    {:ok, source: FakeUpdateSource.handle()}
  end

  # @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: Feed channel is titled OSE Platform Updates and links to the site
  test "feed channel carries the title and site link", %{source: source} do
    xml = SiteMeta.feed_xml(source)

    assert xml =~ "<title>OSE Platform Updates</title>"
    assert xml =~ "<link>#{SiteMeta.site_url()}</link>"
  end

  # @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: Feed lists an item for every update
  test "feed lists one item per update", %{source: source} do
    xml = SiteMeta.feed_xml(source)
    count = xml |> String.split("<item>") |> length() |> Kernel.-(1)

    assert count == 2
  end

  # @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: Every feed link is on the canonical host
  test "every feed link is on the canonical host", %{source: source} do
    xml = SiteMeta.feed_xml(source)

    links =
      Regex.scan(~r/<link>(.*?)<\/link>/, xml, capture: :all_but_first)
      |> List.flatten()

    assert [_ | _] = links

    for link <- links do
      assert link =~ "www.oseplatform.com"
    end
  end

  # @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: RSS feed entries contain required fields
  test "entries carry title, date, link, and description", %{source: source} do
    xml = SiteMeta.feed_xml(source)
    [_, entry] = String.split(xml, "<title>Phase 2 End</title>", parts: 2)

    assert entry =~ ~r/<pubDate>.+<\/pubDate>/
    assert entry =~ "<link>#{SiteMeta.site_url()}/updates/2026-02-06-phase-2</link>"
    assert entry =~ ~r/<description>.+<\/description>/
  end

  # @scenario specs/apps/ose/web/behaviours/backend/rss-feed/rss-feed.feature: Feed item links and guids are bare URLs
  test "feed item links and guids carry no trailing slash", %{source: source} do
    xml = SiteMeta.feed_xml(source)

    urls =
      Regex.scan(~r/<(link|guid)>(.*?)<\/(link|guid)>/, xml, capture: :all_but_first)
      |> Enum.map(&Enum.at(&1, 1))

    item_urls = Enum.reject(urls, &(&1 == SiteMeta.site_url()))

    assert length(item_urls) == 4
    for url <- item_urls, do: refute(String.ends_with?(url, "/"))
  end
end
