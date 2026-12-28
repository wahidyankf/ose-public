defmodule OseWeb.Test.Behaviour.Unit.OperationsSteps do
  @moduledoc """
  Unit steps for the production operations feature: the pure runtime-settings rules, with every value passed in. No
  environment is read, so a missing setting is an empty map.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions

  alias OseWeb.RuntimeSettings

  @key "0123456789abcdefghijklmnopqrstuvwxyz0123456789abcdefghijklmnopqrstuv"

  step "the production configuration is read with SECRET_KEY_BASE unset", context do
    Map.put(context, :env, %{})
  end

  step "the production configuration is read with OSE_WEB_PORT set to {string}",
       %{args: [value]} = context do
    Map.put(context, :env, %{"OSE_WEB_PORT" => value})
  end

  step "the production configuration is read with OSE_WEB_SITE_URL set to {string}",
       %{args: [value]} = context do
    Map.put(context, :env, %{"OSE_WEB_SITE_URL" => value})
  end

  step "the configuration fails with an error naming {string}", %{args: [name]} = context do
    assert {:error, message} = setting(name, context.env)
    assert message =~ name
    assert_other_edges(name)
    context
  end

  step "the test build enables the GraphQL endpoint", context do
    assert OseWebWeb.Router.graphql_enabled?()
    context
  end

  step "a visitor posts a GraphQL query to {string}", %{args: [path]} = context do
    Map.put(context, :path, path)
  end

  step "the path response status is not 404", context do
    # The endpoint is not started here; a matching route is what keeps the request from a 404.
    assert Phoenix.Router.route_info(OseWebWeb.Router, "POST", context.path, "localhost") !=
             :error

    context
  end

  step "the server configuration is read", context do
    Map.put(context, :drain_window_ms, RuntimeSettings.drain_window_ms())
  end

  step "the shutdown drain window is a bounded positive number of milliseconds", context do
    assert context.drain_window_ms in 1..60_000
    context
  end

  defp setting("SECRET_KEY_BASE", env), do: RuntimeSettings.secret_key_base(env)
  defp setting("OSE_WEB_PORT", env), do: RuntimeSettings.port(env)
  defp setting("OSE_WEB_SITE_URL", env), do: RuntimeSettings.site_url(env)

  # The rest of each setting's original unit assertions: the other rejected values and the accepted ones.
  defp assert_other_edges("SECRET_KEY_BASE") do
    assert {:error, _} = RuntimeSettings.secret_key_base(%{"SECRET_KEY_BASE" => "too-short"})
    assert {:ok, @key} = RuntimeSettings.secret_key_base(%{"SECRET_KEY_BASE" => @key})
  end

  defp assert_other_edges("OSE_WEB_PORT") do
    assert {:error, _} = RuntimeSettings.port(%{"OSE_WEB_PORT" => "70000"})
    assert {:ok, 3210} = RuntimeSettings.port(%{})
    assert {:ok, 8080} = RuntimeSettings.port(%{"OSE_WEB_PORT" => "8080"})
  end

  defp assert_other_edges("OSE_WEB_SITE_URL") do
    assert {:error, _} =
             RuntimeSettings.site_url(%{"OSE_WEB_SITE_URL" => "https://www.oseplatform.com/"})

    assert {:error, _} =
             RuntimeSettings.site_url(%{"OSE_WEB_SITE_URL" => "ftp://www.oseplatform.com"})

    assert {:ok, %URI{host: "www.oseplatform.com", scheme: "https"}} =
             RuntimeSettings.site_url(%{})
  end
end
