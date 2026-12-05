import Config

if config_env() == :prod do
  port = System.get_env("OSE_WEB_PORT", "3210") |> String.to_integer()

  config :ose_web, OseWebWeb.Endpoint, http: [ip: {0, 0, 0, 0}, port: port]
end
