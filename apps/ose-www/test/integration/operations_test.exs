defmodule OseWeb.OperationsIntegrationTest do
  @moduledoc """
  Integration proof for production operations: production runtime configuration is read from real config files with real environment variables, the GraphQL endpoint is compiled in for the test build, and the endpoint carries the drain window.
  """

  use ExUnit.Case, async: false

  import Phoenix.ConnTest

  @endpoint OseWebWeb.Endpoint

  @runtime Path.expand("../../config/runtime.exs", __DIR__)
  @env_names ["SECRET_KEY_BASE", "OSE_WEB_PORT", "OSE_WEB_SITE_URL", "OSE_WEB_HOST"]

  setup do
    previous = for name <- @env_names, do: {name, System.get_env(name)}
    for name <- @env_names, do: System.delete_env(name)

    on_exit(fn ->
      for {name, value} <- previous do
        if value, do: System.put_env(name, value), else: System.delete_env(name)
      end
    end)

    :ok
  end

  defp read_prod!, do: Config.Reader.read!(@runtime, env: :prod)

  # @scenario specs/apps/ose/www/behaviours/backend/operations/operations.feature: Booting production without a secret key base fails with a named error
  test "production configuration names SECRET_KEY_BASE when it is unset" do
    error = assert_raise(RuntimeError, fn -> read_prod!() end)
    assert error.message =~ "SECRET_KEY_BASE"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/operations/operations.feature: Booting production with an invalid port fails with a named error
  test "production configuration names OSE_WEB_PORT when it is invalid" do
    System.put_env("SECRET_KEY_BASE", String.duplicate("k", 64))
    System.put_env("OSE_WEB_PORT", "not-a-port")

    error = assert_raise(RuntimeError, fn -> read_prod!() end)
    assert error.message =~ "OSE_WEB_PORT"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/operations/operations.feature: Booting production with a site URL that has a path fails with a named error
  test "production configuration names OSE_WEB_SITE_URL when it has a path" do
    System.put_env("SECRET_KEY_BASE", String.duplicate("k", 64))
    System.put_env("OSE_WEB_SITE_URL", "https://www.oseplatform.com/updates")

    error = assert_raise(RuntimeError, fn -> read_prod!() end)
    assert error.message =~ "OSE_WEB_SITE_URL"
  end

  # @scenario specs/apps/ose/www/behaviours/backend/operations/operations.feature: The GraphQL endpoint is compiled in only where the build enables it
  test "the test build answers the GraphQL endpoint" do
    conn = post(build_conn(), "/api/graphql", %{"query" => "{ updates { slug } }"})

    assert conn.status != 404
  end

  # @scenario specs/apps/ose/www/behaviours/backend/operations/operations.feature: Shutdown gives in-flight requests a bounded drain window
  test "the endpoint carries the drain window" do
    http =
      :ose_web
      |> Application.fetch_env!(OseWebWeb.Endpoint)
      |> Keyword.fetch!(:http)

    assert get_in(http, [:thousand_island_options, :shutdown_timeout]) ==
             OseWeb.RuntimeSettings.drain_window_ms()
  end
end
