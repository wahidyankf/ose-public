defmodule OseWeb.OperationsTest do
  @moduledoc """
  Unit proof for production operations that no scenario drives: blank environment values fall back to the defaults, and
  a site url with a query, fragment, or user info is a named error. The scenarios run through ExBdd in
  behaviour_scenarios_test.exs.
  """

  use ExUnit.Case, async: true

  alias OseWeb.RuntimeSettings

  @key "0123456789abcdefghijklmnopqrstuvwxyz0123456789abcdefghijklmnopqrstuv"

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
end
