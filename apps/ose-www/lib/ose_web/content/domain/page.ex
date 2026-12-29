defmodule OseWeb.Content.Domain.Page do
  @moduledoc """
  A content page parsed from one markdown file: its slug, front-matter metadata,
  rendered HTML, the heading texts and table of contents read from that HTML,
  and its reading time. Pure data; parsing lives in
  `OseWeb.Content.Domain.FrontMatter` and the file adapter.
  """

  @enforce_keys [:slug, :title, :html]
  defstruct slug: nil,
            title: nil,
            date: nil,
            summary: nil,
            description: nil,
            tags: [],
            draft: false,
            html: nil,
            body: [],
            headings: [],
            toc: [],
            reading_time: 1,
            update: false

  @type t :: %__MODULE__{
          slug: String.t(),
          title: String.t(),
          date: DateTime.t() | nil,
          summary: String.t() | nil,
          description: String.t() | nil,
          tags: [String.t()],
          draft: boolean(),
          html: String.t(),
          body: [OseWeb.Content.Domain.FrontMatter.body_node()],
          headings: [String.t()],
          toc: [OseWeb.Content.Domain.FrontMatter.heading()],
          reading_time: pos_integer(),
          update: boolean()
        }

  @months ~w(January February March April May June July August September October November December)

  @doc "A date in long form, such as \"February 8, 2026\"; nil for an undated page."
  @spec long_date(DateTime.t() | nil) :: String.t() | nil
  def long_date(nil), do: nil

  def long_date(%DateTime{} = date) do
    "#{Enum.at(@months, date.month - 1)} #{date.day}, #{date.year}"
  end
end
