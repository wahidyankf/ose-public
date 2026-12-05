defmodule OseWeb.SiteMeta.Domain.Feed do
  @moduledoc """
  Builds the RSS 2.0 feed (`/feed.xml`) from pre-shaped feed entries. Pure:
  the caller supplies the entries and the site origin.
  """

  @channel_title "OSE Platform Updates"

  @type entry :: %{
          title: String.t(),
          slug: String.t(),
          date: DateTime.t() | nil,
          description: String.t()
        }

  @doc "The feed channel title every reader sees."
  @spec channel_title() :: String.t()
  def channel_title, do: @channel_title

  @doc "RSS 2.0 XML for `entries` under `site_url`, newest first."
  @spec build([entry()], String.t()) :: String.t()
  def build(entries, site_url) do
    items = entries |> Enum.map(&item(&1, site_url)) |> Enum.join("\n")

    """
    <?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0">
      <channel>
        <title>#{escape(@channel_title)}</title>
        <link>#{escape(site_url)}</link>
        <description>Updates from the Open Sharia Enterprise Platform.</description>
    #{items}
      </channel>
    </rss>
    """
  end

  defp item(entry, site_url) do
    url = "#{site_url}/updates/#{entry.slug}"

    """
        <item>
          <title>#{escape(entry.title)}</title>
          <link>#{escape(url)}</link>
          <guid>#{escape(url)}</guid>
          <pubDate>#{pub_date(entry.date)}</pubDate>
          <description>#{escape(entry.description)}</description>
        </item>
    """
  end

  # Formats in GMT straight from the UTC fields: the libc-style helpers
  # interpret their input in the machine timezone, which would skew feeds.
  defp pub_date(%DateTime{} = date) do
    days = ~w(Mon Tue Wed Thu Fri Sat Sun)
    months = ~w(Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec)
    weekday = date |> DateTime.to_date() |> Date.day_of_week()

    "#{Enum.at(days, weekday - 1)}, #{pad(date.day)} #{Enum.at(months, date.month - 1)} " <>
      "#{date.year} #{pad(date.hour)}:#{pad(date.minute)}:#{pad(date.second)} GMT"
  end

  defp pub_date(_), do: ""

  defp pad(number), do: number |> Integer.to_string() |> String.pad_leading(2, "0")

  defp escape(text) do
    text
    |> String.replace("&", "&amp;")
    |> String.replace("<", "&lt;")
    |> String.replace(">", "&gt;")
    |> String.replace("\"", "&quot;")
  end
end
