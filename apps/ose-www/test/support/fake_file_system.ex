defmodule OseWeb.Test.FakeFileSystem do
  @moduledoc """
  The in-memory file-system double for FileStore unit proof: `io/1` serves
  `files` (a `%{path => text}` map) through the same `read`/`list`/`regular?`
  shape the production `File` functions provide.
  """

  @doc "An io handle serving exactly `files`."
  @spec io(%{String.t() => String.t()}) :: OseWeb.Content.Adapters.FileStore.io()
  def io(files) when is_map(files) do
    %{
      read: fn path ->
        case Map.fetch(files, path) do
          {:ok, text} -> {:ok, text}
          :error -> {:error, :enoent}
        end
      end,
      list: fn dir ->
        entries =
          files
          |> Map.keys()
          |> Enum.filter(&(Path.dirname(&1) == dir))
          |> Enum.map(&Path.basename/1)

        {:ok, entries}
      end,
      regular?: fn path -> Map.has_key?(files, path) end
    }
  end
end
