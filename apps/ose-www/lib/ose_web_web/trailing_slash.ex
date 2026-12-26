defmodule OseWebWeb.TrailingSlash do
  @moduledoc """
  Redirects a read of a page URL with a trailing slash to its bare form, with a
  301 and the query string kept, so each page has one address. The root path is
  left alone; other methods pass through.
  """

  import Plug.Conn

  @doc false
  @spec init(keyword()) :: keyword()
  def init(opts), do: opts

  @doc false
  @spec call(Plug.Conn.t(), keyword()) :: Plug.Conn.t()
  def call(%Plug.Conn{method: method, request_path: "/" <> _ = path} = conn, _opts)
      when method in ["GET", "HEAD"] and path != "/" do
    if String.ends_with?(path, "/") do
      bare = String.trim_trailing(path, "/")
      query = if conn.query_string == "", do: "", else: "?" <> conn.query_string

      conn
      |> put_resp_header("location", bare <> query)
      |> send_resp(301, "")
      |> halt()
    else
      conn
    end
  end

  def call(conn, _opts), do: conn
end
