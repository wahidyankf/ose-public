defmodule OseWeb.Test.Behaviour.Integration.HealthSteps do
  @moduledoc """
  Integration steps for the health feature: the probe and the readiness answer through the endpoint and router.
  No files, no environment, no clock. The readiness scenario that clears content restores it when the test ends.
  """

  use ExBdd.StepDefinition
  import ExUnit.Assertions
  import Phoenix.ConnTest

  alias OseWeb.Content.Adapters.SnapshotStore

  @endpoint OseWebWeb.Endpoint

  step "the health endpoint is called", context do
    Map.put(context, :response, get(build_conn(), "/health"))
  end

  step "no content has been loaded", context do
    snapshot = SnapshotStore.current()
    SnapshotStore.clear()
    ExUnit.Callbacks.on_exit(fn -> SnapshotStore.restore(snapshot) end)
    context
  end

  step "the response contains status {string}", %{args: [status]} = context do
    conn = context.response
    assert conn.status == 200
    assert Jason.decode!(conn.resp_body) == %{"status" => status}
    context
  end

  step "no commit was built into the image", context do
    previous = Application.get_env(:ose_web, :revision)
    Application.put_env(:ose_web, :revision, nil)
    ExUnit.Callbacks.on_exit(fn -> Application.put_env(:ose_web, :revision, previous) end)
    context
  end

  step "the path response has no header {string}", %{args: [name]} = context do
    assert Plug.Conn.get_resp_header(context.response, name) == []
    context
  end

  step "the path response body contains {string}", %{args: [text]} = context do
    body = context.response.resp_body
    assert body =~ text
    assert Jason.decode!(body) == %{"status" => text}
    context
  end
end
