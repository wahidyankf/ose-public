defmodule OseWeb.RssFeedTest do
  @moduledoc """
  Unit proof for the RSS feed rule that no scenario states: an item without a summary has no description element. The
  feed scenarios run through ExBdd in behaviour_scenarios_test.exs.
  """

  use ExUnit.Case, async: true

  alias OseWeb.SiteMeta
  alias OseWeb.SiteMeta.Domain.Feed
  alias OseWeb.Test.FakeUpdateSource

  defp entry_for(xml, title) do
    xml
    |> String.split("<item>")
    |> Enum.find(&String.contains?(&1, "<![CDATA[#{title}]]>"))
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

  test "the phase 2 entry carries its title, date, link, and description" do
    entry =
      FakeUpdateSource.handle()
      |> SiteMeta.feed_xml()
      |> entry_for("Phase 2 End")

    assert entry =~ ~r/<pubDate>.+<\/pubDate>/
    assert entry =~ "<link>#{SiteMeta.site_url()}/updates/2026-02-06-phase-2/</link>"
    assert entry =~ ~r/<description>.+<\/description>/
  end
end
