defmodule OseWeb.Content.Adapters.FileSystem do
  @moduledoc """
  The disk the file store reads through, and the only module of the content adapter that touches the file system. The
  store resolves every symbolic link on a path and checks that the real location lies under the content directory
  before it reads, so a link that points outside is refused. The read of a listed content file is the one call that
  takes a path built from that directory; it is recorded in the security waivers.
  """

  @doc "Reads a whole file, as File.read/1 does."
  @spec read(Path.t()) :: {:ok, binary()} | {:error, term()}
  # sobelow_skip ["Traversal.FileModule"]
  def read(path), do: File.read(path)

  @doc "The names in a directory, as File.ls/1 does."
  @spec list(Path.t()) :: {:ok, [String.t()]} | {:error, term()}
  def list(dir), do: File.ls(dir)

  @doc "The target of a symbolic link, as File.read_link/1 does; an error when the path is not a link."
  @spec read_link(Path.t()) :: {:ok, String.t()} | {:error, term()}
  def read_link(path), do: File.read_link(path)

  @doc "The working directory, as File.cwd!/0 does."
  @spec cwd() :: Path.t()
  def cwd, do: File.cwd!()

  @doc "Whether a path is a regular file, following symbolic links, as File.regular?/1 does."
  @spec regular?(Path.t()) :: boolean()
  def regular?(path), do: File.regular?(path)
end
