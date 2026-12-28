defmodule OseWeb.Test.Behaviour.Unit.SecurityHeadersSteps do
  @moduledoc """
  Unit steps for the security headers feature: the endpoint header plug applied to each requested path, in process.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Plug.Conn
  import Plug.Test

  alias OseWebWeb.SecurityHeaders

  step "a visitor requests the path {string}", %{args: [path]} = context do
    request = conn(:get, path)

    conn =
      request
      |> SecurityHeaders.call([])
      |> put_status(200)

    Map.put(context, :response, conn)
  end

  step "the path response carries the security headers", context do
    conn = context.response
    assert get_resp_header(conn, "referrer-policy") == ["strict-origin-when-cross-origin"]
    assert get_resp_header(conn, "strict-transport-security") == ["max-age=63072000"]
    assert get_resp_header(conn, "x-content-type-options") == ["nosniff"]
    assert get_resp_header(conn, "x-frame-options") == ["SAMEORIGIN"]
    assert get_resp_header(conn, "x-xss-protection") == ["1; mode=block"]
    assert [csp] = get_resp_header(conn, "content-security-policy")
    assert csp =~ "script-src 'self'"
    refute csp =~ "googletagmanager"
    context
  end
end
