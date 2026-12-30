defmodule OseWeb.Test.DiskContent do
  @moduledoc """
  Installs a temporary content directory of fixture posts for the calling test. The snapshot the store serves is built
  from that directory the way the build builds the site's content, and the previous snapshot and settings are restored
  when the test ends. Only this module reads a real content directory in a test: the disk reads are here, not in the
  application.
  """

  alias OseWeb.Content.Adapters.FileStore
  alias OseWeb.Content.Adapters.SnapshotStore
  alias OseWeb.Test.ContentDir

  @doc """
  Points the search at the fixture content directory for the calling test, and restores the previous search source
  afterwards.
  """
  @spec install_search() :: :ok
  def install_search do
    previous = Application.get_env(:ose_web, OseWeb.Search)

    Application.put_env(:ose_web, OseWeb.Search,
      page_source: OseWeb.Search.Adapters.ContentSource
    )

    ExUnit.Callbacks.on_exit(fn ->
      if previous == nil,
        do: Application.delete_env(:ose_web, OseWeb.Search),
        else: Application.put_env(:ose_web, OseWeb.Search, previous)
    end)

    :ok
  end

  @doc "The disk the fixture store reads through: the real file system, used by no other test code."
  @spec io() :: map()
  def io do
    %{
      read: &File.read/1,
      list: &File.ls/1,
      regular?: &File.regular?/1,
      read_link: &File.read_link/1,
      cwd: &File.cwd!/0
    }
  end

  @doc "Publishes the snapshot read from a fixture directory, in place of the one that serves."
  @spec publish(Path.t()) :: :ok
  def publish(dir) do
    store = FileStore.new(dir, io())
    _ = SnapshotStore.load!(store)
    :ok
  end

  @doc "The fixture directory installed for the calling test."
  @spec dir() :: Path.t()
  def dir, do: Application.fetch_env!(:ose_web, :disk_content_dir)

  @doc "Puts back a snapshot that was published before a test changed it: the compiled one when none was published."
  @spec put_back(SnapshotStore.snapshot() | nil) :: :ok
  def put_back(nil), do: SnapshotStore.reset()
  def put_back(snapshot), do: SnapshotStore.restore(snapshot)

  @doc "Installs the fixture content directory for the calling test and restores the previous settings afterwards."
  @spec install() :: :ok
  def install do
    dir = ContentDir.write()
    System.delete_env("OSE_WEB_SHOW_DRAFTS")
    System.delete_env("OSE_WEB_SITE_URL")
    previous_content = Application.get_env(:ose_web, OseWeb.Content)
    previous_meta = Application.get_env(:ose_web, OseWeb.SiteMeta)
    previous_published = SnapshotStore.override()

    Application.put_env(
      :ose_web,
      OseWeb.Content,
      Keyword.merge(previous_content || [], store: SnapshotStore)
    )

    Application.put_env(:ose_web, OseWeb.SiteMeta,
      page_source: OseWeb.SiteMeta.Adapters.ContentSource
    )

    Application.put_env(:ose_web, :disk_content_dir, dir)
    :ok = publish(dir)

    ExUnit.Callbacks.on_exit(fn ->
      ContentDir.remove(dir)
      System.delete_env("OSE_WEB_SHOW_DRAFTS")
      System.delete_env("OSE_WEB_SITE_URL")
      Application.delete_env(:ose_web, :disk_content_dir)

      if previous_content == nil,
        do: Application.delete_env(:ose_web, OseWeb.Content),
        else: Application.put_env(:ose_web, OseWeb.Content, previous_content)

      if previous_meta == nil,
        do: Application.delete_env(:ose_web, OseWeb.SiteMeta),
        else: Application.put_env(:ose_web, OseWeb.SiteMeta, previous_meta)

      put_back(previous_published)
    end)

    :ok
  end
end
