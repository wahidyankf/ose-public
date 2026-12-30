defmodule OseWeb.ContentContainmentTest do
  @moduledoc """
  Proof that the file store reads a page or an update only when its real location, with every symbolic link on the
  way followed, lies under the content directory. A link that points outside is refused, and a link that stays
  inside is read.
  """

  use ExUnit.Case, async: true

  import ExUnit.CaptureLog, only: [capture_log: 1]

  alias OseWeb.Content.Adapters.FileStore
  alias OseWeb.Test.DiskContent

  @post """
  ---
  title: "Real post"
  date: 2026-01-01T00:00:00Z
  ---
  # Real post
  """

  setup do
    base = Path.join(System.tmp_dir!(), "containment-#{System.unique_integer([:positive])}")
    content = Path.join(base, "content")
    outside = Path.join(base, "outside")
    updates = Path.join(content, "updates")
    about = Path.join(content, "about.md")
    secret = Path.join(outside, "secret.md")
    real = Path.join(updates, "2026-01-01-real.md")

    File.mkdir_p!(updates)
    File.mkdir_p!(outside)
    File.write!(about, "---\ntitle: \"About\"\n---\n# About\n")
    File.write!(secret, "---\ntitle: \"Secret\"\n---\n# Secret\n")
    File.write!(real, @post)
    on_exit(fn -> File.rm_rf!(base) end)

    %{content: content, outside: outside, updates: updates, secret: secret}
  end

  test "a page that is a link to a file outside the content directory is refused", ctx do
    leak = Path.join(ctx.content, "leak.md")
    File.ln_s!(ctx.secret, leak)
    store = FileStore.new(ctx.content, DiskContent.io())

    assert FileStore.get_page(store, "leak") == nil
  end

  test "an updates directory that links to a directory outside is refused", ctx do
    outside_updates = Path.join(ctx.outside, "updates")
    outside_post = Path.join(outside_updates, "2026-02-01-out.md")
    File.rm_rf!(ctx.updates)
    File.mkdir_p!(outside_updates)
    File.write!(outside_post, @post)
    File.ln_s!(outside_updates, ctx.updates)
    store = FileStore.new(ctx.content, DiskContent.io())

    assert FileStore.list_updates(store) == []
  end

  test "an update that links to a file outside is refused, and the real update is still listed",
       ctx do
    leak = Path.join(ctx.updates, "2026-02-01-leak.md")
    File.ln_s!(ctx.secret, leak)

    slugs =
      ctx.content
      |> FileStore.new(DiskContent.io())
      |> FileStore.list_updates()
      |> Enum.map(& &1.slug)

    assert slugs == ["2026-01-01-real"]
  end

  test "an update found by slug through a link outside is refused", ctx do
    leak = Path.join(ctx.updates, "2026-02-01-leak.md")
    File.ln_s!(ctx.secret, leak)
    store = FileStore.new(ctx.content, DiskContent.io())

    assert FileStore.get_page(store, "2026-02-01-leak") == nil
  end

  test "a link that stays inside the content directory is still read", ctx do
    alias_path = Path.join(ctx.content, "alias.md")
    File.ln_s!("about.md", alias_path)
    store = FileStore.new(ctx.content, DiskContent.io())

    assert %{title: "About"} = FileStore.get_page(store, "alias")
  end

  test "a link into a sibling directory that shares the content directory's name is refused",
       ctx do
    sibling = ctx.content <> "-private"
    sibling_secret = Path.join(sibling, "s.md")
    sibling_link = Path.join(ctx.content, "sib.md")
    File.mkdir_p!(sibling)
    File.write!(sibling_secret, "---\ntitle: \"Sibling\"\n---\n# Sibling\n")
    File.ln_s!(sibling_secret, sibling_link)
    store = FileStore.new(ctx.content, DiskContent.io())

    assert FileStore.get_page(store, "sib") == nil
  end

  test "a link target that climbs out through a linked directory is refused", ctx do
    outside_sub = Path.join(ctx.outside, "sub")
    linked_dir = Path.join(ctx.content, "d")
    leak = Path.join(ctx.content, "leak.md")
    climb = Path.join(ctx.updates, "2026-02-02-climb.md")
    File.mkdir_p!(outside_sub)
    File.ln_s!(outside_sub, linked_dir)
    File.ln_s!("d/../secret.md", leak)
    File.ln_s!("../d/../secret.md", climb)
    store = FileStore.new(ctx.content, DiskContent.io())

    assert FileStore.get_page(store, "leak") == nil

    updates = FileStore.list_updates(store)
    slugs = Enum.map(updates, & &1.slug)
    assert slugs == ["2026-01-01-real"]
  end

  test "a link target that starts with a tilde is a literal name inside the content directory",
       ctx do
    tilde = Path.join(ctx.content, "~")
    tilde_page = Path.join(tilde, "page.md")
    tilde_link = Path.join(ctx.content, "tilde.md")
    File.mkdir_p!(tilde)
    File.write!(tilde_page, "---\ntitle: \"Tilde\"\n---\n# Tilde\n")
    File.ln_s!("~/page.md", tilde_link)
    store = FileStore.new(ctx.content, DiskContent.io())

    assert %{title: "Tilde"} = FileStore.get_page(store, "tilde")
  end

  test "a refused file is logged with the reason", ctx do
    log_link = Path.join(ctx.content, "log-leak.md")
    File.ln_s!(ctx.secret, log_link)
    store = FileStore.new(ctx.content, DiskContent.io())

    log = capture_log(fn -> assert FileStore.get_page(store, "log-leak") == nil end)

    assert log =~ "outside the content directory"
  end
end
