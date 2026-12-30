defmodule OseWeb.Content.Adapters.BuildCheck do
  @moduledoc """
  The checks a build makes over the content it compiles. The build fails when the content directory is missing, and
  when a content file yields no page: its front matter is bad, or a link to it is refused. A release therefore never
  ships fewer pages than its content directory holds. The checks are pure over a list of relative paths and a snapshot.
  """

  @doc "The page slugs a content directory must yield, from its files named relative to the directory."
  @spec expected_slugs([Path.t()]) :: [String.t()]
  def expected_slugs(files), do: Enum.flat_map(files, &List.wrap(slug_of(&1)))

  @doc "`:ok` when every expected page is a page of the snapshot, else the slugs of the pages it lacks."
  @spec verify([Path.t()], map()) :: :ok | {:error, [String.t()]}
  def verify(files, snapshot) do
    pages = Enum.reject([snapshot.about | snapshot.updates], &is_nil/1)
    published = Enum.map(pages, & &1.slug)

    case expected_slugs(files) -- published do
      [] -> :ok
      missing -> {:error, missing}
    end
  end

  @doc "`:ok` when the content directory exists, else `{:error, :missing}`."
  @spec require_dir(boolean()) :: :ok | {:error, :missing}
  def require_dir(true), do: :ok
  def require_dir(false), do: {:error, :missing}

  defp slug_of("about.md"), do: "about"

  defp slug_of("updates/" <> name) do
    if String.ends_with?(name, ".md") and not String.starts_with?(name, "_") and
         not String.contains?(name, "/"),
       do: Path.basename(name, ".md")
  end

  defp slug_of(_), do: nil
end
