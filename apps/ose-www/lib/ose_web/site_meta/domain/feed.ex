defmodule OseWeb.SiteMeta.Domain.Feed do
  @moduledoc """
  Builds the RSS 2.0 feed (`/feed.xml`) from pre-shaped feed entries, in the
  structure the reference site published so existing subscribers see the same
  items. Pure: the caller supplies the entries and the site origin.
  """

  @channel_title "OSE Platform Updates"
  @channel_description "Updates on the Open Sharia Enterprise Platform development"

  @type entry :: %{
          title: String.t(),
          slug: String.t(),
          date: DateTime.t() | nil,
          description: String.t() | nil
        }

  @doc "The feed channel title every reader sees."
  @spec channel_title() :: String.t()
  def channel_title, do: @channel_title

  @doc "RSS 2.0 XML for `entries` under `site_url`, newest first."
  @spec build([entry()], String.t()) :: String.t()
  def build(entries, site_url) do
    items = Enum.map_join(entries, "\n", &item(&1, site_url))

    """
    <?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
      <channel>
        <title>#{@channel_title}</title>
        <link>#{escape(site_url)}/updates/</link>
        <description>#{@channel_description}</description>
        <language>en</language>
        <atom:link href="#{escape(site_url)}/feed.xml" rel="self" type="application/rss+xml"/>
    #{items}
      </channel>
    </rss>
    """
  end

  # Each item's link and guid carry the trailing slash the reference feed used. The
  # canonical bare URL answers the slash form with a permanent redirect.
  defp item(entry, site_url) do
    url = escape("#{site_url}/updates/#{entry.slug}/")

    lines =
      [
        "    <item>",
        "      <title>#{cdata(entry.title)}</title>",
        "      <link>#{url}</link>",
        "      <guid>#{url}</guid>"
      ] ++
        Enum.concat([
          pub_date_line(entry.date),
          description_line(entry.description),
          ["    </item>"]
        ])

    Enum.join(lines, "\n")
  end

  defp pub_date_line(nil), do: []
  defp pub_date_line(date), do: ["      <pubDate>#{pub_date(date)}</pubDate>"]

  defp description_line(text) when is_binary(text) and text != "",
    do: ["      <description>#{cdata(text)}</description>"]

  defp description_line(_), do: []

  # Formats in GMT straight from the UTC fields: the libc-style helpers
  # interpret their input in the machine timezone, which would skew feeds.
  defp pub_date(%DateTime{} = date) do
    days = ~w(Mon Tue Wed Thu Fri Sat Sun)
    months = ~w(Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec)

    weekday =
      date
      |> DateTime.to_date()
      |> Date.day_of_week()

    "#{Enum.at(days, weekday - 1)}, #{pad(date.day)} #{Enum.at(months, date.month - 1)} " <>
      "#{date.year} #{pad(date.hour)}:#{pad(date.minute)}:#{pad(date.second)} GMT"
  end

  defp pad(number) do
    number
    |> Integer.to_string()
    |> String.pad_leading(2, "0")
  end

  # A CDATA section cannot contain its own terminator, so it is split around it.
  defp cdata(text), do: "<![CDATA[" <> String.replace(text, "]]>", "]]]]><![CDATA[>") <> "]]>"

  defp escape(text) do
    text
    |> String.replace("&", "&amp;")
    |> String.replace("<", "&lt;")
    |> String.replace(">", "&gt;")
    |> String.replace("\"", "&quot;")
  end
end
