defmodule OseWeb.Content.Domain.Policy do
  @moduledoc """
  The Content listing rules: draft gating and newest-first ordering. Pure.
  """

  alias OseWeb.Content.Domain.Page

  @doc "True when a page may appear in listings under the `show_drafts?` flag."
  @spec visible?(Page.t(), boolean()) :: boolean()
  def visible?(%Page{draft: true}, false), do: false
  def visible?(%Page{}, _), do: true

  @doc "Orders update pages newest first by date; undated pages sink last."
  @spec newest_first([Page.t()]) :: [Page.t()]
  def newest_first(pages) do
    Enum.sort_by(pages, &date_key/1, :desc)
  end

  defp date_key(%Page{date: %DateTime{} = date}), do: DateTime.to_unix(date)
  defp date_key(%Page{}), do: -1
end
