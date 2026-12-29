defmodule OseWebWeb.ErrorHTML do
  @moduledoc """
  The 404 and 500 pages, rendered inside the site layout so a missing page still
  shows the site navigation.
  """

  use Phoenix.Component

  alias OseWebWeb.Layouts

  @doc "The error page body for the template, inside the root layout."
  @spec render(String.t(), map()) :: Phoenix.LiveView.Rendered.t()
  def render("404.html", _),
    do: page("Not Found", "The page you asked for does not exist.")

  def render("500.html", _),
    do: page("Internal Server Error", "Something went wrong. Try again later.")

  defp page(title, message) do
    inner = inner_content(%{title: title, message: message})

    Layouts.root(%{inner_content: inner, page_title: OseWeb.SiteMeta.page_title(title)})
  end

  defp inner_content(assigns) do
    ~H"""
    <section><h1>{@title}</h1><p>{@message}</p></section>
    """
  end
end
