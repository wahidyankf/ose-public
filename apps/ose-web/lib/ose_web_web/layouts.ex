defmodule OseWebWeb.Layouts do
  @moduledoc """
  The root HTML layout every LiveView renders inside.
  """

  use Phoenix.Component

  @doc "The root document: head metadata plus the LiveView content."
  def root(assigns) do
    ~H"""
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Open Sharia Enterprise Platform: the public site." />
        <title>{assigns[:page_title] || "OSE Platform"}</title>
      </head>
      <body>
        <header>
          <nav>
            <a href="/">OSE Platform</a>
            <a href="/about">About</a>
            <a href="/updates">Updates</a>
            <a href="/search">Search</a>
            <a href="/feed.xml">RSS</a>
          </nav>
        </header>
        <main>{@inner_content}</main>
        <footer>
          <p>Open Sharia Enterprise Platform</p>
          <a href="https://github.com/wahidyankf/ose-public">GitHub</a>
          <a href="/feed.xml">RSS</a>
        </footer>
      </body>
    </html>
    """
  end
end
