defmodule OseWeb.Content.Domain.Page do
  @moduledoc """
  A content page parsed from one markdown file: its slug, front-matter metadata,
  rendered HTML, and extracted headings. Pure data; parsing lives in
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
            headings: [],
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
          headings: [String.t()],
          update: boolean()
        }
end
