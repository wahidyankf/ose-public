defmodule OseWeb.Test.Behaviour.Integration.DiagramsSteps do
  @moduledoc """
  Integration steps for the diagrams feature: the About page served through the router references the self-hosted
  mermaid scripts, the init script is served from the site origin, and the policy allows scripts from the site only.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.ConnTest

  @endpoint OseWebWeb.Endpoint

  step "the app is running", context do
    context
  end

  step "a visitor opens the About page", context do
    conn = get(build_conn(), "/about")
    assert conn.status == 200
    Map.put(context, :response, conn)
  end

  step "the page shows a rendered diagram", context do
    assert html_response(context.response, 200) =~ ~s(src="/js/mermaid.min.js")
    assert get(build_conn(), "/js/mermaid-init.js").status == 200
    context
  end

  step "the page reports no content security policy violation", context do
    assert [csp] = Plug.Conn.get_resp_header(context.response, "content-security-policy")
    assert csp =~ "script-src 'self'"
    context
  end
end
