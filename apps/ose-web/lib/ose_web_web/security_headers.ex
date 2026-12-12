defmodule OseWebWeb.SecurityHeaders do
  @moduledoc """
  Sets the security headers on every response the endpoint serves: pages,
  feeds, sitemap, robots, health, assets, and error pages. The set matches the
  ayokoding-web site, with the script policy narrowed to the origin, because the
  site loads no third-party scripts (the self-hosted mermaid script is allowed by
  `script-src 'self'`).
  """

  import Plug.Conn

  @headers [
    {"content-security-policy",
     "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; " <>
       "font-src 'self'; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; " <>
       "object-src 'none'"},
    {"referrer-policy", "strict-origin-when-cross-origin"},
    {"strict-transport-security", "max-age=63072000"},
    {"x-content-type-options", "nosniff"},
    {"x-frame-options", "SAMEORIGIN"},
    {"x-xss-protection", "1; mode=block"}
  ]

  @doc "The header name and value pairs every response carries."
  @spec headers() :: [{String.t(), String.t()}]
  def headers, do: @headers

  @doc false
  @spec init(keyword()) :: keyword()
  def init(opts), do: opts

  @doc false
  @spec call(Plug.Conn.t(), keyword()) :: Plug.Conn.t()
  def call(conn, _opts) do
    Enum.reduce(@headers, conn, fn {name, value}, acc -> put_resp_header(acc, name, value) end)
  end
end
