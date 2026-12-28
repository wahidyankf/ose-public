defmodule OseWeb.Test.RootLayout do
  @moduledoc """
  Renders the site's root layout in process from plain assigns, so unit proofs can check the header and footer every
  page shares without a browser or a request.
  """

  alias OseWebWeb.Layouts
  alias Phoenix.HTML.Safe

  @doc "The root layout's HTML with an empty page body."
  @spec html() :: String.t()
  def html do
    %{inner_content: "", page_title: "OSE Platform"}
    |> Layouts.root()
    |> Safe.to_iodata()
    |> IO.iodata_to_binary()
  end

  @doc "The header element of the rendered layout."
  @spec header(String.t()) :: String.t()
  def header(html) do
    [_, header] = Regex.run(~r/<header class="site-header">(.*?)<\/header>/s, html)
    header
  end
end
