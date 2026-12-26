defmodule OseWebWeb.StaticAssets do
  @moduledoc """
  What the endpoint serves from `priv/static`: the stylesheet, the vendored
  mermaid script and its init script, the favicons, and the update images. Only
  the listed top-level names are served, and every response carries a one-hour
  public cache lifetime.
  """

  @cache_control "public, max-age=3600"
  @only ~w(css js images favicon.ico favicon.png)

  @doc "The cache-control value every static response carries."
  @spec cache_control() :: String.t()
  def cache_control, do: @cache_control

  @doc "The top-level names the static plug serves."
  @spec only() :: [String.t()]
  def only, do: @only

  @doc "Options for `Plug.Static` in the endpoint."
  @spec plug_options() :: keyword()
  def plug_options do
    [at: "/", from: :ose_web, only: @only, headers: %{"cache-control" => @cache_control}]
  end
end
