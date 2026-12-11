defmodule OseWebWeb.Layouts do
  @moduledoc """
  The root HTML layout every page renders inside: the head (title, canonical
  link, favicon, stylesheet, and the self-hosted mermaid scripts), the site
  navigation, the content, and the footer.
  """

  use Phoenix.Component

  alias OseWebWeb.Canonical

  @doc "The root document: head metadata plus the page content."
  def root(assigns) do
    ~H"""
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Open Sharia Enterprise Platform: the public site." />
        <title>{assigns[:page_title] || "OSE Platform"}</title>
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="stylesheet" href="/css/site.css" />
        <%= if assigns[:canonical_path] do %>
          <link rel="canonical" href={Canonical.url(OseWeb.SiteMeta.site_url(), assigns[:canonical_path])} />
        <% end %>
        <script defer src="/js/mermaid.min.js"></script>
        <script defer src="/js/mermaid-init.js"></script>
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
