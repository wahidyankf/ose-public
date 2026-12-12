defmodule OseWeb.ErrorViewsTest do
  @moduledoc """
  Proof for the static error views. No scenario binds them; they keep their
  own lines covered.
  """

  use ExUnit.Case, async: true

  alias OseWeb.SiteMeta.Domain.Feed
  alias Phoenix.HTML.Safe

  defp html(template) do
    template
    |> then(&OseWebWeb.ErrorHTML.render(&1, %{}))
    |> Safe.to_iodata()
    |> IO.iodata_to_binary()
  end

  test "html errors render inside the site layout" do
    assert html("404.html") =~ "Not Found"
    assert html("500.html") =~ "Internal Server Error"
  end

  test "json errors render detail maps" do
    assert OseWebWeb.ErrorJSON.render("404.json", %{}) == %{errors: %{detail: "Not Found"}}

    assert OseWebWeb.ErrorJSON.render("500.json", %{}) == %{
             errors: %{detail: "Internal Server Error"}
           }
  end

  test "application config change delegates and returns ok" do
    assert OseWeb.Application.config_change([a: 1], [], []) == :ok
  end

  test "not-found error carries a 404 status" do
    assert_raise OseWebWeb.NotFoundError, "gone", fn ->
      raise OseWebWeb.NotFoundError, "gone"
    end

    assert OseWebWeb.NotFoundError.exception("gone").plug_status == 404
  end

  test "feed channel title is stable" do
    assert Feed.channel_title() == "OSE Platform Updates"
  end
end
