defmodule OseWebWeb.Layouts do
  @moduledoc """
  The root HTML layout every page renders inside: the head (title, description,
  canonical link, favicon, stylesheet, and the self-hosted mermaid scripts), the
  site header and navigation, the content, and the footer.
  """

  use Phoenix.Component

  alias OseWebWeb.Canonical

  @doc "The root document: head metadata, site header, the page content, and the footer."
  def root(assigns) do
    ~H"""
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={assigns[:meta_description] || OseWeb.SiteMeta.site_description()} />
        <title>{assigns[:page_title] || OseWeb.SiteMeta.page_title(nil)}</title>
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
          <nav aria-label="Main navigation">
            <a href="/">OSE Platform</a>
            <a href="/updates">Updates</a>
            <a href="/about">About</a>
            <a href="https://github.com/wahidyankf/ose-public/tree/main/docs" target="_blank" rel="noopener noreferrer">Documentation</a>
            <a href="https://github.com/wahidyankf/ose-public" target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href="/search">Search</a>
            <a href="/feed.xml">RSS</a>
          </nav>
        </header>
        <main>{@inner_content}</main>
        <footer>
          <p>
            © {Date.utc_today().year} Open Sharia Enterprise Platform ·
            <a href="https://github.com/wahidyankf/ose-public/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT</a>
          </p>
          <a href="https://www.ayokoding.com" target="_blank" rel="noopener noreferrer">AyoKoding</a>
        </footer>
      </body>
    </html>
    """
  end
end
