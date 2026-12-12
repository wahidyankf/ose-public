defmodule OseWeb do
  @moduledoc """
  The OSE Web (Phoenix) OTP application: server-rendered LiveView pages and an
  Absinthe GraphQL API over one Phoenix endpoint, organized in hexagonal
  bounded contexts (`OseWeb.Content`, `OseWeb.Search`, `OseWeb.SiteMeta`).
  """

  # The root boundary exports nothing and no boundary depends on it. Every
  # production module sits in a context or the web layer.
  use Boundary, type: :strict, deps: [], exports: []
end
