defmodule OseWeb.SiteMeta.Domain.Xml do
  @moduledoc """
  XML text escaping shared by the feed and sitemap builders. Pure.
  """

  @doc "Escapes the characters that cannot appear raw in XML element text or a double-quoted attribute."
  @spec escape(String.t()) :: String.t()
  def escape(text) do
    text
    |> String.replace("&", "&amp;")
    |> String.replace("<", "&lt;")
    |> String.replace(">", "&gt;")
    |> String.replace("\"", "&quot;")
  end
end
