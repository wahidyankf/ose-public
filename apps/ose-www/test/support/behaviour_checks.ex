defmodule OseWeb.Test.Behaviour.Checks do
  @moduledoc """
  Assertions that the unit and integration step modules share, so each check is written once. They hold no state and
  read no file.
  """

  import ExUnit.Assertions

  @doc "Each search result has a non-empty title, slug, and excerpt."
  @spec assert_result_fields([map()]) :: :ok
  def assert_result_fields(results) do
    for result <- results do
      assert is_binary(result.title) and result.title != ""
      assert is_binary(result.slug) and result.slug != ""
      assert is_binary(result.excerpt) and result.excerpt != ""
    end

    :ok
  end

  @doc "Each listed update has a title, a date, a summary, and at least one tag."
  @spec assert_update_fields([map()]) :: :ok
  def assert_update_fields(updates) do
    for update <- updates do
      assert is_binary(update.title) and update.title != ""
      assert match?(%DateTime{}, update.date)
      assert is_binary(update.summary) and update.summary != ""
      assert match?([_ | _], update.tags)
    end

    :ok
  end

  @doc "The text as the HTML it renders to."
  @spec escaped(String.t()) :: String.t()
  def escaped(text) do
    text
    |> Phoenix.HTML.html_escape()
    |> Phoenix.HTML.safe_to_string()
  end

  @doc "A pattern for a heading element that holds the text."
  @spec heading_pattern(String.t()) :: Regex.t()
  def heading_pattern(text) do
    escaped_text =
      text
      |> escaped()
      |> Regex.escape()

    ~r/<h\d[^>]*>#{escaped_text}<\/h\d>/
  end

  @doc "How many level-two headings with an id hold the text in the HTML."
  @spec heading_count(String.t(), String.t()) :: non_neg_integer()
  def heading_count(html, text) do
    escaped_text =
      text
      |> escaped()
      |> Regex.escape()

    ~r/<h2 id="[^"]*">#{escaped_text}<\/h2>/
    |> Regex.scan(html)
    |> length()
  end

  @doc "The anchor id a heading's text gives, with its leading hash."
  @spec anchor(String.t()) :: String.t()
  def anchor(heading) do
    slug =
      heading
      |> String.downcase()
      |> String.replace(" ", "-")

    "#" <> slug
  end
end
