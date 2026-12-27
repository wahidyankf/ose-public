defmodule OseWeb.Test.Behaviour.Integration.OperationsSteps do
  @moduledoc """
  Integration steps for the production operations feature: production runtime configuration is read from the real
  config file with real environment variables, the GraphQL endpoint answers the test build, and the endpoint carries
  the drain window. Each scenario starts with the operational environment names removed, and restores them after.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.ConnTest

  alias OseWeb.RuntimeSettings

  @endpoint OseWebWeb.Endpoint

  @runtime Path.expand("../../../../config/runtime.exs", __DIR__)
  @env_names ["SECRET_KEY_BASE", "OSE_WEB_PORT", "OSE_WEB_SITE_URL", "OSE_WEB_HOST"]
  @key_material String.duplicate("k", 64)

  step "the production configuration is read with SECRET_KEY_BASE unset", context do
    isolate_environment()
    context
  end

  step "the production configuration is read with OSE_WEB_PORT set to {string}",
       %{args: [value]} = context do
    isolate_environment()
    System.put_env("SECRET_KEY_BASE", @key_material)
    System.put_env("OSE_WEB_PORT", value)
    context
  end

  step "the production configuration is read with OSE_WEB_SITE_URL set to {string}",
       %{args: [value]} = context do
    isolate_environment()
    System.put_env("SECRET_KEY_BASE", @key_material)
    System.put_env("OSE_WEB_SITE_URL", value)
    context
  end

  step "the configuration fails with an error naming {string}", %{args: [name]} = context do
    error = assert_raise(RuntimeError, fn -> read_prod!() end)
    assert error.message =~ name
    context
  end

  step "the test build enables the GraphQL endpoint", context do
    isolate_environment()
    context
  end

  step "a visitor posts a GraphQL query to {string}", %{args: [path]} = context do
    Map.put(context, :response, post(build_conn(), path, %{"query" => "{ updates { slug } }"}))
  end

  step "the path response status is not 404", context do
    assert context.response.status != 404
    context
  end

  step "the server configuration is read", context do
    isolate_environment()
    context
  end

  step "the shutdown drain window is a bounded positive number of milliseconds", context do
    drain = RuntimeSettings.drain_window_ms()
    assert drain in 1..60_000

    http =
      :ose_web
      |> Application.fetch_env!(OseWebWeb.Endpoint)
      |> Keyword.fetch!(:http)

    assert get_in(http, [:thousand_island_options, :shutdown_timeout]) == drain
    context
  end

  defp read_prod!, do: Config.Reader.read!(@runtime, env: :prod)

  defp isolate_environment do
    previous = for name <- @env_names, do: {name, System.get_env(name)}
    for name <- @env_names, do: System.delete_env(name)

    ExUnit.Callbacks.on_exit(fn -> restore_environment(previous) end)
  end

  defp restore_environment(previous) do
    for {name, value} <- previous do
      if value, do: System.put_env(name, value), else: System.delete_env(name)
    end
  end
end
