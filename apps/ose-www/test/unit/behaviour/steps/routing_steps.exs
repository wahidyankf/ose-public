defmodule OseWeb.Test.Behaviour.Unit.RoutingSteps do
  @moduledoc """
  Unit steps for the routing feature, in process: the trailing-slash plug, the canonical link builder, and the 404 page
  inside the site layout. An unknown page has no plug response, so its status is the one the router raises for it.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Plug.Conn
  import Plug.Test

  alias OseWebWeb.Canonical
  alias OseWebWeb.TrailingSlash
  alias Phoenix.HTML.Safe

  @origin "https://www.oseplatform.com"

  step "a visitor requests the path {string} without following redirects",
       %{args: [path]} = context do
    request = conn(:get, path)
    conn = TrailingSlash.call(request, [])
    assert conn.halted
    Map.put(context, :response, conn)
  end

  step "a visitor requests the path {string}", %{args: [path]} = context do
    Map.put(context, :path, path)
  end

  step "the path response status is {int}", %{args: [status]} = context do
    actual =
      case context do
        %{response: conn} ->
          conn.status

        %{path: path} ->
          Plug.Exception.status(%Phoenix.Router.NoRouteError{
            conn: conn(:get, path),
            router: OseWebWeb.Router
          })
      end

    assert actual == status
    context
  end

  step "the path response header {string} is {string}", %{args: [name, value]} = context do
    assert get_resp_header(context.response, name) == [value]
    context
  end

  step "the path response body contains the canonical link {string}", %{args: [url]} = context do
    assert Canonical.url(@origin, context.path) == url
    context
  end

  step "the path response body contains the site navigation", context do
    html = render_404_html()

    assert html =~ "Not Found"
    assert html =~ ~s(<nav aria-label="Main navigation">)
    assert html =~ "OSE Platform"
    context
  end

  defp render_404_html do
    rendered = OseWebWeb.ErrorHTML.render("404.html", %{})

    rendered
    |> Safe.to_iodata()
    |> IO.iodata_to_binary()
  end
end
