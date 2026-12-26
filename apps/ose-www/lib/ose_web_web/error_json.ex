defmodule OseWebWeb.ErrorJSON do
  @moduledoc """
  Plain JSON error bodies, kept dependency-free for the coverage denominator.
  """

  @spec render(String.t(), map()) :: map()
  def render("404.json", _assigns), do: %{errors: %{detail: "Not Found"}}
  def render("500.json", _assigns), do: %{errors: %{detail: "Internal Server Error"}}
end
