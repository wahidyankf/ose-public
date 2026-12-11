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

  @doc """
  The pages either side of `slug` in a listing: the older one (listed after it)
  and the newer one (listed before it), each nil at an end or when absent.
  """
  @spec neighbours([Page.t()], String.t()) :: {Page.t() | nil, Page.t() | nil}
  def neighbours(pages, slug) do
    case Enum.find_index(pages, &(&1.slug == slug)) do
      nil ->
        {nil, nil}

      index ->
        newer = if index > 0, do: Enum.at(pages, index - 1)
        {Enum.at(pages, index + 1), newer}
    end
  end
end
