defmodule OseWeb.RuntimeSettings do
  @moduledoc """
  The production environment rules, as pure functions over an environment map.
  `config/runtime.exs` reads the environment once and passes it here. Every rule
  returns a named error for the variable that is wrong, so a misconfigured
  production server stops at boot instead of serving with a bad setting.
  """

  @default_port 3210
  @default_site_url "https://www.oseplatform.com"
  @min_secret_length 64
  @drain_window_ms 15_000

  @doc "The secret key base: required, at least #{@min_secret_length} characters."
  @spec secret_key_base(map()) :: {:ok, String.t()} | {:error, String.t()}
  def secret_key_base(env) do
    case present(env, "SECRET_KEY_BASE") do
      nil ->
        error(
          "SECRET_KEY_BASE is required to boot production: set it to a random value of at least #{@min_secret_length} characters"
        )

      value when byte_size(value) < @min_secret_length ->
        error(
          "SECRET_KEY_BASE must be at least #{@min_secret_length} characters, got #{byte_size(value)}"
        )

      value ->
        {:ok, value}
    end
  end

  @doc "The listener port: an integer from 1 to 65535, defaulting to #{@default_port}."
  @spec port(map()) :: {:ok, pos_integer()} | {:error, String.t()}
  def port(env) do
    case present(env, "OSE_WEB_PORT") do
      nil ->
        {:ok, @default_port}

      raw ->
        case Integer.parse(raw) do
          {number, ""} when number in 1..65_535 -> {:ok, number}
          _ -> error("OSE_WEB_PORT must be an integer from 1 to 65535, got #{inspect(raw)}")
        end
    end
  end

  @doc """
  The canonical site origin: an absolute http or https URL with a host and no
  path, query, fragment, or user info. Defaults to the production host.
  """
  @spec site_url(map()) :: {:ok, URI.t()} | {:error, String.t()}
  def site_url(env) do
    raw = present(env, "OSE_WEB_SITE_URL") || @default_site_url
    uri = URI.parse(raw)

    cond do
      uri.scheme not in ["http", "https"] or is_nil(uri.host) ->
        error("OSE_WEB_SITE_URL must be an absolute http or https origin, got #{inspect(raw)}")

      uri.path not in [nil, ""] or uri.query != nil or uri.fragment != nil or uri.userinfo != nil ->
        error(
          "OSE_WEB_SITE_URL must be an origin with no path, query, fragment, or user info, got #{inspect(raw)}"
        )

      true ->
        {:ok, uri}
    end
  end

  @doc "How long the server gives in-flight requests to finish on shutdown, in milliseconds."
  @spec drain_window_ms() :: pos_integer()
  def drain_window_ms, do: @drain_window_ms

  defp present(env, name) do
    case Map.get(env, name) do
      nil -> nil
      "" -> nil
      value -> value
    end
  end

  defp error(message), do: {:error, message}
end
