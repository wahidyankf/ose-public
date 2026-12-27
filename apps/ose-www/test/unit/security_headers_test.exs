defmodule OseWebWeb.SecurityHeadersTest do
  @moduledoc """
  Unit proof for the endpoint-level security header plug's header set and its shared list with the browser pipeline.
  The scenarios that apply the headers to each response run through ExBdd in behaviour_scenarios_test.exs.
  """

  use ExUnit.Case, async: true

  alias OseWebWeb.SecurityHeaders

  test "the plug initialises with its options unchanged" do
    assert SecurityHeaders.init([]) == []
  end

  test "the header set holds the six security headers" do
    assert length(SecurityHeaders.headers()) == 6
  end

  test "the browser pipeline carries the same header set as the endpoint plug" do
    assert OseWebWeb.Router.browser_security_headers() == Map.new(SecurityHeaders.headers())
  end
end
