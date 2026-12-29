defmodule OseWeb.Content.Adapters.FileStore do
  @moduledoc """
  The file-backed content store: markdown files under a content directory.
  `about.md` (and any top-level `*.md`) is a page; every
  `updates/*.md` file is an update post whose slug is its filename without the
  extension. The directory comes from the `OSE_WEB_CONTENT_DIR` environment
  variable, falling back to the application's `:content_dir` (the shipped
  `priv/content` in all environments).

  File access goes through the `:io` handle entry (`read`, `list`, `regular?`, `read_link`,
  `cwd`), defaulting to `OseWeb.Content.Adapters.FileSystem`. Tests inject in-memory doubles, so no
  test reads a real directory unless it means to.
  """

  @behaviour OseWeb.Content.Ports.Store

  alias OseWeb.Content.Adapters.FileSystem
  alias OseWeb.Content.Domain.FrontMatter
  alias OseWeb.Content.Domain.Page

  require Logger

  @type io :: %{
          read: (Path.t() -> {:ok, String.t()} | {:error, term()}),
          list: (Path.t() -> {:ok, [String.t()]} | {:error, term()}),
          regular?: (Path.t() -> boolean()),
          read_link: (Path.t() -> {:ok, Path.t()} | {:error, term()}),
          cwd: (-> Path.t())
        }

  @impl OseWeb.Content.Ports.Store
  def list_updates(store) do
    store
    |> updates_dir()
    |> markdown_files(io(store))
    |> Enum.map(&read_update(store, &1))
    |> Enum.reject(&is_nil/1)
  end

  @impl OseWeb.Content.Ports.Store
  def get_page(store, slug) do
    dir = content_dir(store)
    top_level = Path.join(dir, slug <> ".md")

    if valid_slug?(slug) and io(store).regular?.(top_level),
      do: read_page(store, top_level, slug, false),
      else: find_update(store, slug)
  end

  @doc "A handle over the content directory the application serves."
  @spec new(String.t() | nil, io()) :: OseWeb.Content.Ports.Store.handle()
  def new(
        dir \\ nil,
        io \\ %{
          read: &FileSystem.read/1,
          list: &FileSystem.list/1,
          regular?: &FileSystem.regular?/1,
          read_link: &FileSystem.read_link/1,
          cwd: &FileSystem.cwd/0
        }
      ) do
    %{adapter: __MODULE__, dir: dir || content_dir(%{}), io: io}
  end

  # A slug is a file name, never a path: only plain names are probed under the content directory.
  defp valid_slug?(slug), do: Regex.match?(~r/\A[a-z0-9][a-z0-9_-]*\z/i, slug)

  defp find_update(store, slug) do
    store
    |> updates_dir()
    |> markdown_files(io(store))
    |> Enum.find_value(fn path ->
      if Path.basename(path, ".md") == slug, do: read_page(store, path, slug, true)
    end)
  end

  defp io(%{io: io}), do: io

  # A file is read only when its real location lies under the real content directory. Every symbolic link on the way
  # is followed, so a link that points outside is refused and a link that stays inside is read. A refused file is
  # logged, and a read opens the path as written, so a link swapped between the check and the read is not covered;
  # the content directory is written by the repository, not by a visitor.
  defp read_contained(store, path) do
    with root when is_binary(root) <- real_path(store, content_dir(store)),
         target when is_binary(target) <- real_path(store, path),
         true <- inside?(target, root) do
      io(store).read.(target)
    else
      _ -> refused(path)
    end
  end

  defp refused(path) do
    Logger.warning("content file refused: " <> path <> " resolves outside the content directory")
    {:error, :outside_content_dir}
  end

  @max_links 40

  # The real location of a path, walked one component at a time from the root. A parent reference climbs from the
  # directory already resolved, never from the text, and a symbolic link is replaced by its target, which is walked
  # the same way from the directory that holds the link. A relative path starts from the working directory. nil
  # means too many links.
  defp real_path(store, path) do
    absolute = if Path.type(path) == :absolute, do: path, else: Path.join(io(store).cwd.(), path)
    resolve(components(absolute), "/", store, 0)
  end

  defp components(path), do: String.split(path, "/", trim: true)

  defp resolve([], current, _, _), do: current
  defp resolve(["." | rest], current, store, links), do: resolve(rest, current, store, links)

  defp resolve([".." | rest], current, store, links),
    do: resolve(rest, Path.dirname(current), store, links)

  defp resolve([part | rest], current, store, links) do
    candidate = Path.join(current, part)

    case io(store).read_link.(candidate) do
      {:ok, _} when links >= @max_links ->
        nil

      {:ok, target} ->
        base = if Path.type(target) == :absolute, do: "/", else: current
        resolve(components(target) ++ rest, base, store, links + 1)

      {:error, _} ->
        resolve(rest, candidate, store, links)
    end
  end

  # The root with a trailing slash, so a sibling whose name starts with the same text is never inside it.
  defp inside?(target, root) do
    target == root or String.starts_with?(target, String.trim_trailing(root, "/") <> "/")
  end

  defp content_dir(%{dir: dir}) when is_binary(dir), do: dir

  defp content_dir(_) do
    System.get_env("OSE_WEB_CONTENT_DIR") ||
      Application.get_env(:ose_web, :content_dir, default_content_dir())
  end

  defp default_content_dir do
    :ose_web
    |> :code.priv_dir()
    |> Path.join("content")
  end

  defp updates_dir(store) do
    store
    |> content_dir()
    |> Path.join("updates")
  end

  defp markdown_files(dir, io) do
    case io.list.(dir) do
      {:ok, names} ->
        names
        |> Enum.filter(&(String.ends_with?(&1, ".md") and not String.starts_with?(&1, "_")))
        |> Enum.map(&Path.join(dir, &1))
        |> Enum.sort()

      {:error, _} ->
        []
    end
  end

  defp read_update(store, path) do
    read_page(store, path, Path.basename(path, ".md"), true)
  end

  defp read_page(store, path, slug, update?) do
    with {:ok, text} <- read_contained(store, path),
         {:ok, meta, body} <- FrontMatter.parse(text) do
      build_page(meta, body, slug, update?)
    else
      _ -> nil
    end
  end

  defp build_page(meta, body, slug, update?) do
    html = FrontMatter.render_html(body)
    tree = FrontMatter.body_tree(body)

    %Page{
      slug: slug,
      title: meta["title"] || slug,
      date: parse_date(meta["date"]),
      summary: meta["summary"],
      description: meta["description"],
      tags: List.wrap(meta["tags"]),
      draft: meta["draft"] == true,
      html: html,
      body: tree,
      headings: FrontMatter.heading_texts(tree),
      toc: FrontMatter.toc(tree),
      reading_time: FrontMatter.reading_time(body),
      update: update?
    }
  end

  defp parse_date(binary) when is_binary(binary) do
    case DateTime.from_iso8601(binary) do
      {:ok, date, _} -> date
      _ -> nil
    end
  end

  defp parse_date(_), do: nil
end
