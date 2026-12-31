defmodule OseWeb.Test.Behaviour.Unit.HealthSteps do
  @moduledoc """
  Unit steps for the health feature: the probe and the readiness answer, in process, with the snapshot and the built
  commit passed in.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Plug.Test

  @loaded %{about: %{slug: "about"}, updates: [%{slug: "2026-02-04-phase-1"}]}

  step "the health endpoint is called", context do
    request = conn(:get, "/health")
    conn = OseWebWeb.HealthController.call(request, :index)
    Map.put(context, :response, conn)
  end

  step "no content has been loaded", context do
    Map.put(context, :snapshot, %{about: nil, updates: []})
  end

  step "the image was built from the commit {string}", %{args: [sha]} = context do
    Map.put(context, :revision, sha)
  end

  step "no commit was built into the image", context do
    Map.put(context, :revision, nil)
  end

  step "a visitor requests the path {string}", %{args: [path]} = context do
    snapshot = Map.get(context, :snapshot, @loaded)
    request = conn(:get, path)

    conn =
      OseWebWeb.HealthController.respond_ready(request, snapshot, Map.get(context, :revision))

    Map.put(context, :response, conn)
  end

  step "the response contains status {string}", %{args: [status]} = context do
    conn = context.response
    assert conn.status == 200
    assert Jason.decode!(conn.resp_body) == %{"status" => status}
    context
  end

  step "the path response status is {int}", %{args: [status]} = context do
    assert context.response.status == status
    context
  end

  step "the path response body contains {string}", %{args: [text]} = context do
    body = context.response.resp_body
    assert body =~ text
    assert Jason.decode!(body) == %{"status" => text}
    context
  end

  step "the path response header {string} is {string}", %{args: [name, value]} = context do
    assert Plug.Conn.get_resp_header(context.response, name) == [value]
    context
  end

  step "the path response has no header {string}", %{args: [name]} = context do
    assert Plug.Conn.get_resp_header(context.response, name) == []
    context
  end
end
