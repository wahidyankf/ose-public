defmodule OseWeb.OperationsTest do
  @moduledoc """
  Unit proof for production operations: the pure runtime-settings rules (named fail-fast errors) and the GraphQL and drain settings. No environment is read: every value is passed in.
  """

  use ExUnit.Case, async: true

  alias OseWeb.RuntimeSettings

  @key "0123456789abcdefghijklmnopqrstuvwxyz0123456789abcdefghijklmnopqrstuv"

  # @scenario specs/apps/ose/web/behaviours/backend/operations/operations.feature: Booting production without a secret key base fails with a named error
  test "a missing secret key base is a named error" do
    assert {:error, message} = RuntimeSettings.secret_key_base(%{})
    assert message =~ "SECRET_KEY_BASE"
    assert {:error, _} = RuntimeSettings.secret_key_base(%{"SECRET_KEY_BASE" => "too-short"})
    assert {:ok, @key} = RuntimeSettings.secret_key_base(%{"SECRET_KEY_BASE" => @key})
  end

  test "blank environment values fall back to the defaults" do
    assert {:ok, 3210} = RuntimeSettings.port(%{"OSE_WEB_PORT" => ""})

    assert {:ok, %URI{host: "www.oseplatform.com"}} =
             RuntimeSettings.site_url(%{"OSE_WEB_SITE_URL" => ""})

    assert {:ok, @key} = RuntimeSettings.secret_key_base(%{"SECRET_KEY_BASE" => @key})
    assert {:error, _} = RuntimeSettings.secret_key_base(%{"SECRET_KEY_BASE" => ""})
  end

  test "a site url with a query, fragment, or user info is a named error" do
    for raw <- [
          "https://www.oseplatform.com?x=1",
          "https://www.oseplatform.com#top",
          "https://user@www.oseplatform.com"
        ] do
      assert {:error, message} = RuntimeSettings.site_url(%{"OSE_WEB_SITE_URL" => raw})
      assert message =~ "OSE_WEB_SITE_URL"
    end
  end

  # @scenario specs/apps/ose/web/behaviours/backend/operations/operations.feature: Booting production with an invalid port fails with a named error
  test "an invalid port is a named error" do
    assert {:error, message} = RuntimeSettings.port(%{"OSE_WEB_PORT" => "not-a-port"})
    assert message =~ "OSE_WEB_PORT"
    assert {:error, _} = RuntimeSettings.port(%{"OSE_WEB_PORT" => "70000"})
    assert {:ok, 3210} = RuntimeSettings.port(%{})
    assert {:ok, 8080} = RuntimeSettings.port(%{"OSE_WEB_PORT" => "8080"})
  end

  # @scenario specs/apps/ose/web/behaviours/backend/operations/operations.feature: Booting production with a site URL that has a path fails with a named error
  test "a site url with a path is a named error" do
    assert {:error, message} =
             RuntimeSettings.site_url(%{
               "OSE_WEB_SITE_URL" => "https://www.oseplatform.com/updates"
             })

    assert message =~ "OSE_WEB_SITE_URL"

    assert {:error, _} =
             RuntimeSettings.site_url(%{"OSE_WEB_SITE_URL" => "https://www.oseplatform.com/"})

    assert {:error, _} =
             RuntimeSettings.site_url(%{"OSE_WEB_SITE_URL" => "ftp://www.oseplatform.com"})

    assert {:ok, %URI{host: "www.oseplatform.com", scheme: "https"}} =
             RuntimeSettings.site_url(%{})
  end

  # @scenario specs/apps/ose/web/behaviours/backend/operations/operations.feature: The GraphQL endpoint is compiled in only where the build enables it
  test "the test build compiles the GraphQL endpoint in" do
    assert OseWebWeb.Router.graphql_enabled?()
  end

  # @scenario specs/apps/ose/web/behaviours/backend/operations/operations.feature: Shutdown gives in-flight requests a bounded drain window
  test "the drain window is a bounded positive number of milliseconds" do
    drain = RuntimeSettings.drain_window_ms()

    assert drain in 1..60_000
  end
end
