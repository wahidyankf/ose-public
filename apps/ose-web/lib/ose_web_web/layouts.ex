defmodule OseWebWeb.Layouts do
  @moduledoc """
  The root HTML layout every page renders inside: the head (title, description,
  canonical link, favicon, the theme script and stylesheet, and the self-hosted
  mermaid and search scripts), the site header with the search button and the
  theme toggle, the search dialog, the content, and the footer.

  The theme script is synchronous and comes before the stylesheet, so the saved
  theme applies before first paint. The search script is deferred and only
  enhances the search button, which is a plain link to the search page without
  JavaScript.
  """

  use Phoenix.Component

  import OseWebWeb.Icons

  alias OseWebWeb.Canonical

  @doc "The root document: head metadata, site header, search dialog, the page content, and the footer."
  @spec root(map()) :: Phoenix.LiveView.Rendered.t()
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
        <script src="/js/theme.js"></script>
        <link rel="stylesheet" href="/css/site.css" />
        <%= if assigns[:canonical_path] do %>
          <link rel="canonical" href={Canonical.url(OseWeb.SiteMeta.site_url(), assigns[:canonical_path])} />
        <% end %>
        <script defer src="/js/mermaid.min.js"></script>
        <script type="module" src="/js/mermaid-init.js"></script>
        <script defer src="/js/search.js"></script>
      </head>
      <body>
        <header class="site-header">
          <a class="brand" href="/">OSE Platform</a>
          <nav aria-label="Main navigation">
            <a href="/updates">Updates</a>
            <a href="/about">About</a>
            <a href="https://github.com/wahidyankf/ose-public/tree/main/docs" target="_blank" rel="noopener noreferrer">Documentation</a>
            <a href="https://github.com/wahidyankf/ose-public" target="_blank" rel="noopener noreferrer">GitHub</a>
          </nav>
          <span class="header-spacer" aria-hidden="true"></span>
          <a class="search-pill" href="/search" data-search-open aria-label="Search">
            <.search_icon />
            <span class="search-pill-text">Search...</span>
            <kbd>Cmd K</kbd>
          </a>
          <button type="button" class="icon-button theme-toggle" data-theme-toggle aria-label="Toggle theme">
            <.sun_icon class="icon icon-sun" />
            <.moon_icon class="icon icon-moon" />
          </button>
        </header>
        <main>{@inner_content}</main>
        <dialog id="search-dialog" class="search-dialog" aria-labelledby="search-dialog-title">
          <div class="search-dialog-panel">
            <h2 id="search-dialog-title" class="visually-hidden">Search</h2>
            <form method="get" action="/search" role="search" class="search-dialog-form">
              <input
                id="search-dialog-input"
                type="search"
                name="q"
                placeholder="Search pages..."
                autocomplete="off"
                aria-label="Search pages"
                aria-controls="search-results"
              />
              <button type="button" class="icon-button" data-search-close aria-label="Close search">
                <.close_icon />
              </button>
            </form>
            <p class="search-dialog-status" role="status">Type to search...</p>
            <ul id="search-results" class="search-results"></ul>
          </div>
        </dialog>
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
