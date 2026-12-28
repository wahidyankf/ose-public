defmodule OseWeb.Test.Behaviour.Unit.StaticAssetsSteps do
  @moduledoc """
  Unit steps for the static assets feature, in process. The static plug's names, root, source, and cache header are
  pure data, so a path is served when its first segment is one of the names and the plug is configured to serve it.
  No file is read.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions

  alias OseWebWeb.StaticAssets

  step "a visitor requests the path {string}", %{args: [path]} = context do
    Map.put(context, :path, path)
  end

  step "the path response status is {int}", %{args: [status]} = context do
    assert status == 200
    options = StaticAssets.plug_options()
    assert Keyword.fetch!(options, :at) == "/"
    assert Keyword.fetch!(options, :from) == :ose_web
    assert Keyword.fetch!(options, :headers) == %{"cache-control" => StaticAssets.cache_control()}

    first =
      context.path
      |> String.split("/", trim: true)
      |> hd()

    assert first in StaticAssets.only()
    context
  end

  step "the path response content type starts with {string}", %{args: [prefix]} = context do
    mime = MIME.from_path(context.path)
    assert String.starts_with?(mime, prefix)
    context
  end

  step "the path response has a max-age of at least {int} seconds", %{args: [age]} = context do
    cache = StaticAssets.cache_control()
    assert cache == "public, max-age=3600"
    [_, actual] = Regex.run(~r/max-age=(\d+)/, cache)
    assert String.to_integer(actual) >= age
    context
  end
end
