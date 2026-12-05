defmodule OseWebWeb.ErrorHTML do
  @moduledoc """
  Plain HTML error pages, kept dependency-free for the coverage denominator.
  """

  def render("404.html", _assigns), do: "Not Found"
  def render("500.html", _assigns), do: "Internal Server Error"
end
