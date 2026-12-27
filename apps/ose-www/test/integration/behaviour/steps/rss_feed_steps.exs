defmodule OseWeb.Test.Behaviour.Integration.RssFeedSteps do
  @moduledoc """
  Integration steps for the RSS feed: the feed served over HTTP from the fixture content directory.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.ConnTest

  @endpoint OseWebWeb.Endpoint

  @site "https://www.oseplatform.com"

  step "the content repository contains update posts", context do
    context
  end

  step "the content repository contains an update post with title {string} and date {string}",
       context do
    context
  end

  step "the RSS feed is generated", context do
    Map.put(context, :response, get(build_conn(), "/feed.xml"))
  end

  step "the feed has a channel with title {string}", %{args: [title]} = context do
    assert context.response.status == 200
    assert context.response.resp_body =~ "<title>#{title}</title>"
    context
  end

  step "the feed has a channel link to the updates page", context do
    assert context.response.resp_body =~ "<link>#{@site}/updates/</link>"
    context
  end

  step "the feed has a channel description {string}", %{args: [description]} = context do
    assert context.response.resp_body =~ "<description>#{description}</description>"
    context
  end

  step "the feed declares the language {string}", %{args: [language]} = context do
    assert context.response.resp_body =~ "<language>#{language}</language>"
    context
  end

  step "the feed declares its self link {string}", %{args: [link]} = context do
    assert context.response.resp_body =~
             ~s(<atom:link href="#{link}" rel="self" type="application/rss+xml"/>)

    context
  end

  step "the feed contains item elements for each update", context do
    count =
      context.response.resp_body
      |> String.split("<item>")
      |> length()
      |> Kernel.-(1)

    assert count == 3
    context
  end

  step "every feed link is on the canonical host {string}", %{args: [host]} = context do
    links =
      ~r/<link>(.*?)<\/link>/
      |> Regex.scan(context.response.resp_body, capture: :all_but_first)
      |> List.flatten()

    assert [_ | _] = links

    for link <- links do
      assert link =~ host
    end

    context
  end

  step "the feed entry has the title {string}", %{args: [title]} = context do
    [_, entry] =
      String.split(context.response.resp_body, "<title><![CDATA[#{title}]]></title>", parts: 2)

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
    assert context.response.resp_body =~ "<title><![CDATA[#{title}]]></title>"
    assert context.response.resp_body =~ "<description><![CDATA[#{description}]]></description>"
    context
  end

  step "every feed item link and guid is an update URL with a trailing slash", context do
    urls =
      Regex.scan(~r/<(link|guid)>(.*?)<\/\1>/, context.response.resp_body,
        capture: :all_but_first
      )

    item_urls = for [_, url] <- urls, url != "#{@site}/updates/", do: url
    assert length(item_urls) == 6
    for url <- item_urls, do: assert(String.ends_with?(url, "/"))
    context
  end

  step "the feed entry for {string} has the publication date {string}",
       %{args: [title, date]} = context do
    assert context.response.resp_body =~ "<title><![CDATA[#{title}]]></title>"
    assert context.response.resp_body =~ "<pubDate>#{date}</pubDate>"
    context
  end
end
