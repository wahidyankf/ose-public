defmodule OseWeb.ContentContainmentTest do
  @moduledoc """
  Proof that the file store reads a page or an update only when its real location, with every symbolic link on the
  way followed, lies under the content directory. A link that points outside is refused, and a link that stays
  inside is read.
  """

  use ExUnit.Case, async: true

  alias OseWeb.Content.Adapters.FileStore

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
    store = FileStore.new(ctx.content)

    assert FileStore.get_page(store, "leak") == nil
  end

  test "an updates directory that links to a directory outside is refused", ctx do
    outside_updates = Path.join(ctx.outside, "updates")
    outside_post = Path.join(outside_updates, "2026-02-01-out.md")
    File.rm_rf!(ctx.updates)
    File.mkdir_p!(outside_updates)
    File.write!(outside_post, @post)
    File.ln_s!(outside_updates, ctx.updates)
    store = FileStore.new(ctx.content)

    assert FileStore.list_updates(store) == []
  end

  test "an update that links to a file outside is refused, and the real update is still listed",
       ctx do
    leak = Path.join(ctx.updates, "2026-02-01-leak.md")
    File.ln_s!(ctx.secret, leak)

    slugs =
      ctx.content
      |> FileStore.new()
      |> FileStore.list_updates()
      |> Enum.map(& &1.slug)

    assert slugs == ["2026-01-01-real"]
  end

  test "an update found by slug through a link outside is refused", ctx do
    leak = Path.join(ctx.updates, "2026-02-01-leak.md")
    File.ln_s!(ctx.secret, leak)
    store = FileStore.new(ctx.content)

    assert FileStore.get_page(store, "2026-02-01-leak") == nil
  end

  test "a link that stays inside the content directory is still read", ctx do
    alias_path = Path.join(ctx.content, "alias.md")
    File.ln_s!("about.md", alias_path)
    store = FileStore.new(ctx.content)

    assert %{title: "About"} = FileStore.get_page(store, "alias")
  end
end
