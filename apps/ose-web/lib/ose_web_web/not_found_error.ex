defmodule OseWebWeb.NotFoundError do
  @moduledoc """
  Raised when a LiveView mount finds no resource for its parameters. The
  endpoint renders the 404 page for it over real HTTP.
  """

  defexception [:message, plug_status: 404]
end
