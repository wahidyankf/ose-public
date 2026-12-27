defmodule OseWeb.Test.DiskContent do
  @moduledoc """
  Points the integration endpoint at a temporary content directory of fixture posts, and restores the previous settings
  when the calling test ends. The feed and sitemap scenarios that read the content repository install it.
  """

  alias OseWeb.Content.Adapters.FileStore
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

  @doc "Installs the fixture content directory for the calling test and restores the previous settings afterwards."
  @spec install() :: :ok
  def install do
    dir = ContentDir.write()
    System.delete_env("OSE_WEB_CONTENT_DIR")
    System.delete_env("OSE_WEB_SHOW_DRAFTS")
    System.delete_env("OSE_WEB_SITE_URL")
    previous_content = Application.get_env(:ose_web, OseWeb.Content)
    previous_meta = Application.get_env(:ose_web, OseWeb.SiteMeta)
    previous_dir = Application.get_env(:ose_web, :content_dir)

    Application.put_env(
      :ose_web,
      OseWeb.Content,
      Keyword.merge(previous_content || [], store: FileStore)
    )

    Application.put_env(:ose_web, OseWeb.SiteMeta,
      page_source: OseWeb.SiteMeta.Adapters.ContentSource
    )

    Application.put_env(:ose_web, :content_dir, dir)

    ExUnit.Callbacks.on_exit(fn ->
      ContentDir.remove(dir)
      System.delete_env("OSE_WEB_CONTENT_DIR")
      System.delete_env("OSE_WEB_SHOW_DRAFTS")
      System.delete_env("OSE_WEB_SITE_URL")

      if previous_content == nil,
        do: Application.delete_env(:ose_web, OseWeb.Content),
        else: Application.put_env(:ose_web, OseWeb.Content, previous_content)

      if previous_meta == nil,
        do: Application.delete_env(:ose_web, OseWeb.SiteMeta),
        else: Application.put_env(:ose_web, OseWeb.SiteMeta, previous_meta)

      if previous_dir == nil,
        do: Application.delete_env(:ose_web, :content_dir),
        else: Application.put_env(:ose_web, :content_dir, previous_dir)
    end)

    :ok
  end
end
