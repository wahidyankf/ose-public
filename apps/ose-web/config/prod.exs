import Config

config :ose_web, OseWebWeb.Endpoint,
  server: true,
  secret_key_base: System.fetch_env!("SECRET_KEY_BASE"),
  url: [host: System.get_env("OSE_WEB_HOST", "www.oseplatform.com"), scheme: "https", port: 443]

config :logger, level: :info
