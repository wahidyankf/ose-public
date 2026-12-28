defmodule OseWeb.Test.Behaviour.Unit.RssFeedSteps do
  @moduledoc """
  Unit steps for the RSS feed: the feed built from an in-memory update source, and the feed controller's response
  headers. No files, no environment, no clock.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Plug.Conn
  import Plug.Test

  alias OseWeb.SiteMeta
  alias OseWeb.Test.FakeUpdateSource
  alias OseWebWeb.SiteMetaController

  @site "https://www.oseplatform.com"

  step "the content repository contains update posts", context do
    Map.put(context, :source, FakeUpdateSource.handle())
  end

  step "the content repository contains an update post with title {string} and date {string}",
       context do
    Map.put(context, :source, FakeUpdateSource.handle())
  end

  step "the RSS feed is generated", context do
    Map.put(context, :xml, SiteMeta.feed_xml(context.source))
  end

  step "a visitor requests the path {string}", %{args: [path]} = context do
    assert path == "/feed.xml"
    Map.put(context, :response, SiteMetaController.call(conn(:get, path), :feed))
  end

  step "the path response content type is {string}", %{args: [content_type]} = context do
    assert get_resp_header(context.response, "content-type") == [content_type]
    context
  end

  step "the path response has a max-age of {int} seconds", %{args: [age]} = context do
    assert get_resp_header(context.response, "cache-control") == ["public, max-age=#{age}"]
    context
  end

  step "the feed has a channel with title {string}", %{args: [title]} = context do
    assert context.xml =~ "<title>#{title}</title>"
    context
  end

  step "the feed has a channel link to the updates page", context do
    assert context.xml =~ "<link>#{SiteMeta.site_url()}/updates/</link>"
    context
  end

  step "the feed has a channel description {string}", %{args: [description]} = context do
    assert context.xml =~ "<description>#{description}</description>"
    context
  end

  step "the feed declares the language {string}", %{args: [language]} = context do
    assert context.xml =~ "<language>#{language}</language>"
    context
  end

  step "the feed declares its self link {string}", %{args: [link]} = context do
    assert context.xml =~ ~s(<atom:link href="#{link}" rel="self" type="application/rss+xml"/>)
    context
  end

  step "the feed contains item elements for each update", context do
    count =
      context.xml
      |> String.split("<item>")
      |> length()
      |> Kernel.-(1)

    assert count == 3
    context
  end

  step "every feed link is on the canonical host {string}", %{args: [host]} = context do
    links =
      ~r/<link>(.*?)<\/link>/
      |> Regex.scan(context.xml, capture: :all_but_first)
      |> List.flatten()

    assert [_ | _] = links

    for link <- links do
      assert link =~ host
    end

    context
  end

  step "the feed entry has the title {string}", %{args: [title]} = context do
    entry = entry_for(context.xml, title)
    assert entry =~ "<![CDATA[#{title}]]>"
    Map.put(context, :entry, entry)
  end

  step "the feed entry has a publication date", context do
    assert context.entry =~ ~r/<pubDate>.+<\/pubDate>/
    context
  end

  step "the feed entry has a link to the update page", context do
    assert context.entry =~ "<link>#{@site}/updates/2026-02-08-phase-0/</link>"
    context
  end

  step "the feed entry has a description", context do
    assert context.entry =~ ~r/<description>.+<\/description>/
    context
  end

  step "the feed item for {string} has the full description {string}",
       %{args: [title, description]} = context do
    entry = entry_for(context.xml, title)
    assert entry =~ "<description><![CDATA[#{description}]]></description>"
    assert String.length(description) > 160
    context
  end

  step "every feed item link and guid is an update URL with a trailing slash", context do
    urls =
      ~r/<(link|guid)>(.*?)<\/(link|guid)>/
      |> Regex.scan(context.xml, capture: :all_but_first)
      |> Enum.map(&Enum.at(&1, 1))

    item_urls = Enum.reject(urls, &(&1 == "#{SiteMeta.site_url()}/updates/"))
    assert length(item_urls) == 6
    for url <- item_urls, do: assert(String.ends_with?(url, "/"))
    context
  end

  step "the feed entry for {string} has the publication date {string}",
       %{args: [title, date]} = context do
    assert entry_for(context.xml, title) =~ "<pubDate>#{date}</pubDate>"
    context
  end

  defp entry_for(xml, title) do
    xml
    |> String.split("<item>")
    |> Enum.find(&String.contains?(&1, "<![CDATA[#{title}]]>"))
  end
end
