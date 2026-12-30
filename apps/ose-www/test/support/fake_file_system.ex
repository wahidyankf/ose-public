defmodule OseWeb.Test.FakeFileSystem do
  @moduledoc """
  The in-memory file-system double for FileStore unit proof: `io/1` serves
  `files` (a `%{path => text}` map) through the same `read`/`list`/`regular?`
  shape the production `File` functions provide. It has no symbolic links and a fixed
  working directory, so a unit test never reads the real disk. `mutable/1` serves a map that a
  test can change after the handle is built, so a scenario can change a file on
  disk after the build.
  """

  @doc "An io handle serving exactly `files`."
  @spec io(%{String.t() => String.t()}) :: OseWeb.Content.Adapters.FileStore.io()
  def io(files) when is_map(files), do: handle(fn -> files end)

  @doc """
  An io handle over a mutable disk, and the process that holds the disk. Change a
  file with `write/3`; every later read through the handle sees the change.
  """
  @spec mutable(%{String.t() => String.t()}) :: {OseWeb.Content.Adapters.FileStore.io(), pid()}
  def mutable(files) when is_map(files) do
    {:ok, disk} = Agent.start_link(fn -> files end)
    {handle(fn -> Agent.get(disk, & &1) end), disk}
  end

  @doc "Sets the text of one file on a mutable disk, creating the file when it is absent."
  @spec write(pid(), String.t(), String.t()) :: :ok
  def write(disk, path, text) when is_binary(text) do
    Agent.update(disk, &Map.put(&1, path, text))
  end

  defp handle(current) do
    %{
      read: fn path ->
        case Map.fetch(current.(), path) do
          {:ok, text} -> {:ok, text}
          :error -> {:error, :enoent}
        end
      end,
      list: fn dir ->
        entries =
          current.()
          |> Map.keys()
          |> Enum.filter(&(Path.dirname(&1) == dir))
          |> Enum.map(&Path.basename/1)

        {:ok, entries}
      end,
      regular?: fn path -> Map.has_key?(current.(), path) end,
      read_link: fn _ -> {:error, :einval} end,
      cwd: fn -> "/" end
    }
  end
end
