defmodule OseWebWeb.ErrorHTML do
  @moduledoc """
  The 404 and 500 pages, rendered inside the site layout so a missing page still
  shows the site navigation.
  """

  alias OseWebWeb.Layouts

  @doc "The error page body for `template`, inside the root layout."
  @spec render(String.t(), map()) :: Phoenix.LiveView.Rendered.t()
  def render("404.html", _assigns),
    do: page("Not Found", "The page you asked for does not exist.")

  def render("500.html", _assigns),
    do: page("Internal Server Error", "Something went wrong. Try again later.")

  defp page(title, message) do
    inner = Phoenix.HTML.raw(~s(<section><h1>#{title}</h1><p>#{message}</p></section>))

    # The rendered layout is safe markup; a plain binary would be escaped.
    Layouts.root(%{inner_content: inner, page_title: OseWeb.SiteMeta.page_title(title)})
  end
end
