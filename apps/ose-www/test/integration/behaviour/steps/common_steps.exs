defmodule OseWeb.Test.Behaviour.Integration.CommonSteps do
  @moduledoc """
  Steps shared by the integration-level feature scenarios: the background, and the request and response checks that
  every endpoint scenario makes through the endpoint and router.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.ConnTest

  alias OseWeb.Test.DiskContent

  @endpoint OseWebWeb.Endpoint

  # The endpoint serves the fixture content directory for every integration scenario, as the level's former tests did.
  step "the API is running", context do
    DiskContent.install()
    context
  end

  step "a visitor requests the path {string}", %{args: [path]} = context do
    Map.put(context, :response, request(path))
  end

  # A request for a page that does not exist raises NotFoundError in the test client; the endpoint answers it with
  # the 404 that error carries.
  defp request(path) do
    get(build_conn(), path)
  rescue
    error in OseWebWeb.NotFoundError ->
      Plug.Conn.put_status(build_conn(), Plug.Exception.status(error))
  end

  step "the path response status is {int}", %{args: [status]} = context do
    assert context.response.status == status
    context
  end

  step "the path response content type starts with {string}", %{args: [prefix]} = context do
    assert [content_type] = Plug.Conn.get_resp_header(context.response, "content-type")
    assert String.starts_with?(content_type, prefix)
    context
  end

  step "the path response content type is {string}", %{args: [content_type]} = context do
    assert Plug.Conn.get_resp_header(context.response, "content-type") == [content_type]
    context
  end

  step "the path response has a max-age of {int} seconds", %{args: [age]} = context do
    assert Plug.Conn.get_resp_header(context.response, "cache-control") == [
             "public, max-age=#{age}"
           ]

    context
  end

  step "the path response has a max-age of at least {int} seconds", %{args: [age]} = context do
    assert [cache] = Plug.Conn.get_resp_header(context.response, "cache-control")
    assert cache =~ ~r/max-age=(\d+)/
    [_, actual] = Regex.run(~r/max-age=(\d+)/, cache)
    assert String.to_integer(actual) >= age
    context
  end
end
