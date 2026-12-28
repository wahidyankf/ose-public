defmodule OseWeb.Test.Behaviour.Integration.RoutingSteps do
  @moduledoc """
  Integration steps for the routing feature: trailing-slash redirects, the canonical link in the rendered layout, and
  the 404 page inside the layout, through the endpoint and router.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.ConnTest

  @endpoint OseWebWeb.Endpoint

  step "a visitor requests the path {string} without following redirects",
       %{args: [path]} = context do
    Map.put(context, :response, get(build_conn(), path))
  end

  step "the path response header {string} is {string}", %{args: [name, value]} = context do
    assert Plug.Conn.get_resp_header(context.response, name) == [value]
    context
  end

  step "the path response body contains the canonical link {string}", %{args: [url]} = context do
    html = html_response(context.response, 200)
    assert html =~ ~s(<link rel="canonical" href="#{url}")
    context
  end

  step "the path response body contains the site navigation", context do
    body = context.response.resp_body
    assert body =~ ~s(<nav aria-label="Main navigation">)
    assert body =~ "Not Found"
    context
  end
end
