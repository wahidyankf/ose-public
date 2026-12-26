defmodule OseWebWeb.Caching do
  @moduledoc "The cache-control header the feed, sitemap, robots, and static assets share."

  import Plug.Conn

  @doc "Marks the response publicly cacheable for `seconds`."
  @spec public(Plug.Conn.t(), non_neg_integer()) :: Plug.Conn.t()
  def public(conn, seconds) when is_integer(seconds) and seconds >= 0 do
    put_resp_header(conn, "cache-control", "public, max-age=#{seconds}")
  end
end
