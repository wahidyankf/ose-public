defmodule OseWeb.Content.Adapters.FileSystem do
  @moduledoc """
  The disk the file store reads through, and the only module of the content adapter that touches the file system. The
  store checks that every path it passes here lies under the content directory before it reads.
  """

  @doc "Reads a whole file, as `File.read/1` does."
  @spec read(Path.t()) :: {:ok, binary()} | {:error, term()}
  def read(path), do: :file.read_file(path)

  @doc "The names in a directory, as `File.ls/1` does."
  @spec list(Path.t()) :: {:ok, [String.t()]} | {:error, term()}
  def list(dir) do
    with {:ok, names} <- :file.list_dir(dir), do: {:ok, Enum.map(names, &to_string/1)}
  end

  @doc "The target of a symbolic link, as `File.read_link/1` does; an error when the path is not a link."
  @spec read_link(Path.t()) :: {:ok, String.t()} | {:error, term()}
  def read_link(path) do
    with {:ok, target} <- :file.read_link_all(path), do: {:ok, to_string(target)}
  end

  @doc "Whether a path is a regular file, following symbolic links, as `File.regular?/1` does."
  @spec regular?(Path.t()) :: boolean()
  def regular?(path), do: :filelib.is_regular(path)
end
