defmodule OseWeb.Test.Behaviour.Integration.SecurityHeadersSteps do
  @moduledoc """
  Integration steps for the security headers feature: every response class the endpoint serves carries the six headers.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions

  @headers %{
    "referrer-policy" => "strict-origin-when-cross-origin",
    "strict-transport-security" => "max-age=63072000",
    "x-content-type-options" => "nosniff",
    "x-frame-options" => "SAMEORIGIN",
    "x-xss-protection" => "1; mode=block"
  }

  step "the path response carries the security headers", context do
    conn = context.response

    for {name, value} <- @headers do
      assert Plug.Conn.get_resp_header(conn, name) == [value], "#{name} on #{conn.request_path}"
    end

    assert [csp] = Plug.Conn.get_resp_header(conn, "content-security-policy")
    assert csp =~ "script-src 'self'"
    context
  end
end
