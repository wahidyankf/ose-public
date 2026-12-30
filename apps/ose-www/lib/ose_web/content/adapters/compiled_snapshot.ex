defmodule OseWeb.Content.Adapters.CompiledSnapshot do
  @moduledoc """
  The site content, compiled into the build. The module reads the content directory while the build compiles, and
  embeds the snapshot that the store serves: the about page and every update, drafts included. A running release reads
  no content file, and its container needs no source tree, because the pages are in the compiled module.

  Each file and directory under the content directory is an external resource, so a change, an addition, or a removal
  recompiles this module on the next build. In development the code reloader compiles on the next request, so an edit
  shows without a restart. The directory is read through FileStore with its containment rules: a link that points
  outside the content directory is refused.

  The directory is `config :ose_web, OseWeb.Content.Adapters.CompiledSnapshot, content_dir: ...`. Every build reads the site's `priv/content`,
  except the e2e and gate builds, which name the fixture corpus.
  """

  alias OseWeb.Content.Adapters.BuildCheck
  alias OseWeb.Content.Adapters.FileStore
  alias OseWeb.Content.Adapters.SnapshotStore

  configured = Application.compile_env!(:ose_web, [__MODULE__, :content_dir])
  @content_dir configured
  @pattern Path.join(@content_dir, "**/*")
  @tracked [@content_dir | Path.wildcard(@pattern)]

  # The one call that reads a content file. It runs while this module compiles, never while the release serves.
  @io %{
    read: &File.read/1,
    list: &File.ls/1,
    regular?: &File.regular?/1,
    read_link: &File.read_link/1,
    cwd: &File.cwd!/0
  }

  for path <- @tracked do
    @external_resource path
  end

  directory_present? = File.dir?(@content_dir)
  content_present? = BuildCheck.require_dir(directory_present?)

  unless content_present? == :ok do
    raise CompileError,
      description:
        "the content directory #{@content_dir} does not exist, so the build has no pages to compile",
      file: __ENV__.file,
      line: __ENV__.line
  end

  store = FileStore.new(@content_dir, @io)
  @snapshot SnapshotStore.build(store)

  # Every markdown file of the directory must have become a page, so a page the build would drop fails the build.
  @markdown_pattern Path.join(@content_dir, "**/*.md")
  @markdown for path <- Path.wildcard(@markdown_pattern), do: Path.relative_to(path, @content_dir)

  case BuildCheck.verify(@markdown, @snapshot) do
    :ok ->
      :ok

    {:error, missing} ->
      raise CompileError,
        description:
          "content pages dropped at build: #{Enum.join(missing, ", ")} (bad front matter, or a refused link)",
        file: __ENV__.file,
        line: __ENV__.line
  end

  @doc "The directory the snapshot was compiled from."
  @spec content_dir() :: Path.t()
  def content_dir, do: @content_dir

  @doc "The paths whose change recompiles this module: the content directory and every file and directory under it."
  @spec external_resources() :: [Path.t()]
  def external_resources, do: @tracked

  @doc "The snapshot compiled from the content directory."
  @spec snapshot() :: SnapshotStore.snapshot()
  def snapshot, do: @snapshot
end
