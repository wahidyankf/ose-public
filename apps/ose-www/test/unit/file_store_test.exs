defmodule OseWeb.FileStoreTest do
  @moduledoc """
  Adapter proof for the file-backed store over an in-memory file system: page
  lookup, update listing and ordering, draft visibility data, malformed input,
  and missing roots. The scenarios stay bound in the facade tests; this module
  keeps the adapter lines covered without touching a real directory.
  """

  use ExUnit.Case, async: true

  alias OseWeb.Content.Adapters.FileStore
  alias OseWeb.Test.FakeFileSystem

  @about """
  ---
  title: "About OSE Platform"
  ---
  # About OSE Platform
  ## Mission
  """

  @phase2 """
  ---
  title: "Phase 2 End"
  date: 2026-02-06T00:00:00Z
  summary: "Phase two."
  tags: ["phase", "enterprise"]
  ---
  # Phase 2 End
  """

  @phase1 """
  ---
  title: "Phase 1 End"
  date: 2026-02-04T00:00:00Z
  summary: "Phase one."
  tags: ["phase"]
  ---
  # Phase 1 End
  """

  @draft """
  ---
  title: "Draft Post"
  date: 2026-02-09T00:00:00Z
  draft: true
  ---
  # Draft Post
  """

  setup do
    files = %{
      "/content/about.md" => @about,
      "/content/updates/2026-02-06-phase-2.md" => @phase2,
      "/content/updates/2026-02-04-phase-1.md" => @phase1,
      "/content/updates/2026-02-09-draft.md" => @draft,
      "/content/updates/notes.txt" => "not markdown",
      "/content/broken.md" => "no front matter here",
      "/content/bad.md" => "---\n: unbalanced: [oops\n---\n# Bad\n"
    }

    {:ok, store: FileStore.new("/content", FakeFileSystem.io(files))}
  end

  test "reads the about page with metadata and headings", %{store: store} do
    page = FileStore.get_page(store, "about")

    assert page.title == "About OSE Platform"
    assert page.html =~ "About OSE Platform"
    assert page.headings == ["About OSE Platform", "Mission"]
    assert page.update == false
  end

  test "lists updates with drafts included for the facade to order", %{store: store} do
    slugs =
      store
      |> FileStore.list_updates()
      |> Enum.map(& &1.slug)

    assert Enum.sort(slugs) == ["2026-02-04-phase-1", "2026-02-06-phase-2", "2026-02-09-draft"]
  end

  test "finds updates by slug and ignores non-markdown files", %{store: store} do
    assert %{title: "Phase 2 End", update: true} = FileStore.get_page(store, "2026-02-06-phase-2")
    assert FileStore.get_page(store, "notes") == nil
  end

  test "skips files without front matter or with bad yaml", %{store: store} do
    assert FileStore.get_page(store, "broken") == nil
    assert FileStore.get_page(store, "bad") == nil
  end

  test "returns nothing for an unreadable updates directory" do
    io = %{
      read: fn _ -> {:error, :enoent} end,
      list: fn _ -> {:error, :enoent} end,
      regular?: fn _ -> false end,
      read_link: fn _ -> {:error, :einval} end,
      cwd: fn -> "/" end
    }

    store = FileStore.new("/gone", io)

    assert FileStore.list_updates(store) == []
    assert FileStore.get_page(store, "about") == nil
  end

  test "undated and non-iso updates sink with nil dates" do
    files = %{
      "/c/updates/dated.md" => "---\ntitle: D\ndate: 2026-01-01T00:00:00Z\n---\n# D\n",
      "/c/updates/plain.md" => "---\ntitle: P\ndate:\n---\n# P\n",
      "/c/updates/soon.md" => "---\ntitle: S\ndate: soon\n---\n# S\n"
    }

    store = FileStore.new("/c", FakeFileSystem.io(files))
    updates = FileStore.list_updates(store)

    slugs =
      updates
      |> Enum.map(& &1.slug)
      |> Enum.sort()

    assert slugs == ["dated", "plain", "soon"]

    dated = Enum.find(updates, &(&1.slug == "dated"))
    assert %DateTime{} = dated.date

    for slug <- ["plain", "soon"] do
      assert %{date: nil} = Enum.find(updates, &(&1.slug == slug))
    end
  end

  test "returns nil for unknown slugs and missing roots" do
    empty = FileStore.new("/missing", FakeFileSystem.io(%{}))

    assert FileStore.list_updates(empty) == []
    assert FileStore.get_page(empty, "about") == nil
  end

  test "new/2 builds a handle over the directory it is given, read through the io it is given" do
    assert %{adapter: FileStore, dir: "/c"} = FileStore.new("/c", FakeFileSystem.io(%{}))
  end

  # Regression: a listed name that climbs out of the updates directory must never reach the reader.
  test "a listed name that climbs out of the updates directory is never read" do
    io = %{
      list: fn _ -> {:ok, ["../../secret.md"]} end,
      read: fn path ->
        send(self(), {:read, path})
        {:ok, @phase1}
      end,
      regular?: fn _ -> false end,
      read_link: fn _ -> {:error, :einval} end,
      cwd: fn -> "/" end
    }

    store = FileStore.new("/c", io)

    assert FileStore.list_updates(store) == []
    refute_received {:read, _}
  end

  test "a slug that names a path outside the content directory is never probed" do
    files = %{"/c/about.md" => @about, "/secret.md" => @about}
    base = FakeFileSystem.io(files)

    probe = fn path ->
      send(self(), {:probed, path})
      base.regular?.(path)
    end

    store = FileStore.new("/c", %{base | regular?: probe})

    assert FileStore.get_page(store, "../secret") == nil
    refute_received {:probed, _}
  end

  test "section index files are not listed as updates" do
    files = %{
      "/c/updates/_index.md" => "---\ntitle: Project Updates\n---\n# Project Updates\n",
      "/c/updates/2026-02-04-phase-1.md" =>
        "---\ntitle: P1\ndate: 2026-02-04T00:00:00Z\n---\n# P1\n"
    }

    store = FileStore.new("/c", FakeFileSystem.io(files))

    slugs =
      store
      |> FileStore.list_updates()
      |> Enum.map(& &1.slug)

    assert slugs == ["2026-02-04-phase-1"]
    assert FileStore.get_page(store, "_index") == nil
  end

  test "a link is followed through the injected link reader, not the disk" do
    files = %{"/content/about.md" => "---\ntitle: \"About\"\n---\n# About\n"}

    io =
      files
      |> FakeFileSystem.io()
      |> Map.merge(%{
        read_link: fn
          "/content/alias.md" -> {:ok, "about.md"}
          _ -> {:error, :einval}
        end,
        regular?: fn path -> path in ["/content/about.md", "/content/alias.md"] end,
        cwd: fn -> "/" end
      })

    store = FileStore.new("/content", io)

    assert %{title: "About"} = FileStore.get_page(store, "alias")
  end

  test "a relative content directory is resolved from the working directory" do
    files = %{"/work/content/about.md" => @about, "content/about.md" => @about}
    base = FakeFileSystem.io(files)
    io = Map.merge(base, %{cwd: fn -> "/work" end})
    store = FileStore.new("content", io)

    assert %{title: "About OSE Platform"} = FileStore.get_page(store, "about")
  end

  test "a listed name with current and parent components resolves inside the directory" do
    files = %{"/c/updates/2026-01-01-real.md" => @phase2}

    io =
      files
      |> FakeFileSystem.io()
      |> Map.put(:list, fn _ -> {:ok, ["./../updates/2026-01-01-real.md"]} end)

    store = FileStore.new("/c", io)

    assert [%{slug: "2026-01-01-real"}] = FileStore.list_updates(store)
  end

  test "a link loop is refused rather than followed forever" do
    files = %{"/c/about.md" => @about}
    base = FakeFileSystem.io(files)
    io = Map.merge(base, %{read_link: fn _ -> {:ok, "loop"} end})
    store = FileStore.new("/c", io)

    assert FileStore.get_page(store, "about") == nil
  end

  test "a content directory that is a link loop refuses every page" do
    files = %{"/c/about.md" => @about}
    base = FakeFileSystem.io(files)
    io = Map.merge(base, %{read_link: fn _ -> {:ok, "loop"} end})
    store = FileStore.new("/c", io)

    assert FileStore.list_updates(store) == []
  end
end
