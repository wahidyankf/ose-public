defmodule OseWeb.Test do
  @moduledoc false

  # Test support boundary: doubles, fixtures, and content builders. Checks are
  # off in both directions by intent — doubles stand in for ports and reach
  # into domain structs, which is exactly their job. This module is compiled
  # only in the test environment.
  use Boundary, top_level?: true, check: [in: false, out: false]
end
