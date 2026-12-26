defmodule OseWebWeb.PageLive do
  @moduledoc """
  Every public page, dispatched on `live_action`: the landing page (`:home`),
  the about page (`:about`), the updates listing (`:updates`), one update
  post (`:update`), and the search page (`:search`).

  One LiveView module keeps the lifecycle in one place (the `use
  Phoenix.LiveView` macro leaves its `defmodule` line outside cover
  instrumentation, so a module per page would each carry an uncoverable
  line). The `*_data` functions below load through any Content store or page
  source so unit proof can inject doubles; `mount/3` uses the live ones.
  Unknown update slugs raise `OseWebWeb.NotFoundError` so the endpoint
  answers 404.
  """

  use Phoenix.LiveView

  import OseWebWeb.Icons

  alias OseWeb.SiteMeta

  @updates_description "Weekly and monthly updates on OSE Platform development"

  @doc "The static landing content the hero renders."
  @spec home_data() :: %{title: String.t(), mission: String.t()}
  def home_data do
    %{
      title: "Open Sharia Enterprise Platform",
      mission:
        "Open-source (MIT) platform for Sharia-compliant enterprise solutions. Starting with individual productivity tools, expanding to MSME, then enterprise."
    }
  end

  @doc """
  The browser title and meta description of a page, from its live action and the
  loaded page (nil when none was loaded). A page without its own description or
  summary carries the site description.
  """
  @spec meta(atom(), OseWeb.Content.page() | nil) :: %{
          title: String.t(),
          description: String.t()
        }
  def meta(:home, _),
    do: %{title: SiteMeta.page_title(nil), description: SiteMeta.site_description()}

  def meta(:about, page), do: named_meta(page, "About")

  def meta(:updates, _),
    do: %{title: SiteMeta.page_title("Updates"), description: @updates_description}

  def meta(:update, page), do: named_meta(page, "Update")

  def meta(:search, _),
    do: %{title: SiteMeta.page_title("Search"), description: SiteMeta.site_description()}

  defp named_meta(%{} = page, _) do
    %{title: SiteMeta.page_title(page.title), description: described(page)}
  end

  defp named_meta(nil, fallback_name) do
    %{title: SiteMeta.page_title(fallback_name), description: SiteMeta.site_description()}
  end

  defp described(page) do
    Enum.find_value([page.description, page.summary], SiteMeta.site_description(), &present/1)
  end

  defp present(text) when is_binary(text), do: if(String.trim(text) == "", do: nil, else: text)
  defp present(_), do: nil

  @doc "The about page from `store`."
  @spec about_page(OseWeb.Content.store_handle()) :: OseWeb.Content.page() | nil
  def about_page(store \\ OseWeb.Content.store()) do
    OseWeb.Content.get_page("about", store)
  end

  @doc "Published updates, newest first, from `store`."
  @spec updates_list(OseWeb.Content.store_handle(), boolean()) :: [OseWeb.Content.page()]
  def updates_list(store \\ OseWeb.Content.store(), show_drafts? \\ OseWeb.Content.show_drafts?()) do
    OseWeb.Content.list_updates(store, show_drafts?)
  end

  @doc "The update post for `slug` from `store`, or nil."
  @spec update_page(String.t(), OseWeb.Content.store_handle()) :: OseWeb.Content.page() | nil
  def update_page(slug, store \\ OseWeb.Content.store()) do
    OseWeb.Content.get_page(slug, store)
  end

  @doc "Search results for `query`, at most `limit`, from `source`."
  @spec search_results(String.t(), pos_integer(), OseWeb.Search.source() | nil) ::
          [OseWeb.Search.result()]
  def search_results(query, limit \\ 10, source \\ nil)

  def search_results("", _, _), do: []

  def search_results(query, limit, nil) do
    OseWeb.Search.search(query, limit)
  end

  def search_results(query, limit, source) do
    OseWeb.Search.search(query, limit, source)
  end

  @impl Phoenix.LiveView
  def mount(params, _, socket) do
    {:ok, assign_action(socket.assigns.live_action, params, socket)}
  end

  defp assign_action(:home, _, socket) do
    socket
    |> assign(Map.to_list(home_data()))
    |> assign_meta(:home, nil)
  end

  defp assign_action(:about, _, socket) do
    page = about_page()

    socket
    |> assign(page: page)
    |> assign_meta(:about, page)
  end

  defp assign_action(:updates, _, socket) do
    socket
    |> assign(updates: updates_list())
    |> assign_meta(:updates, nil)
  end

  defp assign_action(:update, %{"slug" => slug}, socket) do
    case update_page(slug) do
      nil ->
        raise OseWebWeb.NotFoundError, "no such update: #{slug}"

      post ->
        {previous, next} = OseWeb.Content.neighbours(slug)

        socket
        |> assign(post: post, previous_update: previous, next_update: next)
        |> assign_meta(:update, post)
    end
  end

  defp assign_action(:search, _, socket) do
    socket
    |> assign(query: "", results: [])
    |> assign_meta(:search, nil)
  end

  defp assign_meta(socket, action, page) do
    %{title: title, description: description} = meta(action, page)
    assign(socket, page_title: title, meta_description: description)
  end

  @impl Phoenix.LiveView
  def handle_params(%{"q" => query}, _, %{assigns: %{live_action: :search}} = socket) do
    {:noreply, assign(socket, query: query, results: search_results(query))}
  end

  def handle_params(_, _, socket) do
    {:noreply, socket}
  end

  @impl Phoenix.LiveView
  def render(%{live_action: :home} = assigns) do
    ~H"""
    <section class="landing">
      <div class="hero">
        <h1>Open Sharia Enterprise Platform</h1>
        <p class="tagline"><strong>Built in the Open · Sharia-Compliant · Enterprise-Ready</strong></p>
        <p class="mission">{@mission}</p>
        <p class="hero-actions">
          <a class="button button-primary" href="/about">Learn More →</a>
          <a class="button button-outline" href="https://github.com/wahidyankf/ose-public" target="_blank" rel="noopener noreferrer">GitHub →</a>
        </p>
      </div>
      <div class="why">
        <h2>Why Open Source?</h2>
        <ul class="reasons">
          <li><strong>Transparency &amp; Trust</strong> — Full visibility into compliance implementation and security practices</li>
          <li><strong>Accessible Code</strong> — Anyone can read, learn from, and self-host the platform</li>
          <li><strong>Converts to MIT</strong> — Each release becomes fully open-source after 2 years</li>
        </ul>
        <p>Currently in pre-alpha development.</p>
      </div>
      <div class="social">
        <a href="https://github.com/wahidyankf/ose-public" aria-label="GitHub" class="icon-button"><.github_icon /><span class="visually-hidden">GitHub</span></a>
        <a href="/feed.xml" aria-label="RSS feed" class="icon-button"><.rss_icon /><span class="visually-hidden">RSS</span></a>
      </div>
    </section>
    """
  end

  # Repository-authored markdown, rendered to HTML by design; no visitor input reaches it.
  # Revisit by 2027-03-26.
  # sobelow_skip ["XSS.Raw"]
  def render(%{live_action: :about} = assigns) do
    ~H"""
    <%= if @page do %>
      <div class="page-layout">
        <article>
          <.breadcrumb trail={[{"Home", "/"}]} />
          <h1>{@page.title}</h1>
          <p class="page-meta">{@page.reading_time} min read</p>
          <div class="prose">{Phoenix.HTML.raw(@page.html)}</div>
        </article>
        <.table_of_contents entries={@page.toc} />
      </div>
    <% else %>
      <article>
        <h1>About</h1>
        <p>Missing content.</p>
      </article>
    <% end %>
    """
  end

  def render(%{live_action: :updates} = assigns) do
    ~H"""
    <section class="updates-page">
      <h1>Project Updates</h1>
      <p class="lede">Stay informed about the latest developments in the Open Sharia Enterprise Platform.</p>
      <ul class="update-list">
        <%= for update <- @updates do %>
          <li>
            <a href={"/updates/#{update.slug}"}>{update.title}</a>
            <time :if={update.date} datetime={DateTime.to_iso8601(update.date)}>{OseWeb.Content.long_date(update.date)}</time>
            <p class="update-summary">{update.summary}</p>
            <.tag_list tags={update.tags} />
          </li>
        <% end %>
      </ul>
    </section>
    """
  end

  # Repository-authored markdown, rendered to HTML by design; no visitor input reaches it.
  # Revisit by 2027-03-26.
  # sobelow_skip ["XSS.Raw"]
  def render(%{live_action: :update} = assigns) do
    ~H"""
    <div class="page-layout">
      <article>
        <.breadcrumb trail={[{"Home", "/"}, {"Updates", "/updates"}]} />
        <h1>{@post.title}</h1>
        <p class="page-meta">
          <time :if={@post.date} datetime={DateTime.to_iso8601(@post.date)}>{OseWeb.Content.long_date(@post.date)}</time>
          <span>{@post.reading_time} min read</span>
        </p>
        <.tag_list tags={@post.tags} />
        <div class="prose">{Phoenix.HTML.raw(@post.html)}</div>
        <nav class="prev-next" aria-label="Previous and next updates">
          <div :if={@previous_update}>
            <span>Previous</span>
            <a rel="prev" href={"/updates/#{@previous_update.slug}"}>{@previous_update.title}</a>
          </div>
          <div :if={@next_update}>
            <span>Next</span>
            <a rel="next" href={"/updates/#{@next_update.slug}"}>{@next_update.title}</a>
          </div>
        </nav>
      </article>
      <.table_of_contents entries={@post.toc} />
    </div>
    """
  end

  def render(%{live_action: :search} = assigns) do
    ~H"""
    <section class="search-page">
      <h1>Search</h1>
      <form method="get" action="/search" class="search-form" role="search">
        <input type="search" name="q" value={@query} placeholder="Search content" aria-label="Search content" />
        <button type="submit" class="button button-primary">Search</button>
      </form>
      <ul class="search-results">
        <%= for result <- @results do %>
          <li>
            <a href={result_path(result.slug)}>{result.title}</a>
            <p>{result.excerpt}</p>
          </li>
        <% end %>
      </ul>
      <%= if @query != "" and @results == [] do %>
        <p>No results found.</p>
      <% end %>
    </section>
    """
  end

  attr(:trail, :list, required: true)

  defp breadcrumb(assigns) do
    ~H"""
    <nav aria-label="Breadcrumb">
      <ol>
        <li :for={{label, href} <- @trail}><a href={href}>{label}</a></li>
      </ol>
    </nav>
    """
  end

  attr(:tags, :list, required: true)

  defp tag_list(assigns) do
    ~H"""
    <ul :if={@tags != []} class="tags" aria-label="Tags">
      <li :for={tag <- @tags}>{tag}</li>
    </ul>
    """
  end

  attr(:entries, :list, required: true)

  defp table_of_contents(assigns) do
    ~H"""
    <aside :if={@entries != []} aria-label="Table of contents">
      <h3>Table of Contents</h3>
      <ul>
        <li :for={entry <- @entries} class={"toc-level-#{entry.level}"}>
          <a href={"#" <> entry.id}>{entry.text}</a>
        </li>
      </ul>
    </aside>
    """
  end

  @doc "The page path a search result links to: the about page or an update post."
  @spec result_path(String.t()) :: String.t()
  def result_path("about"), do: "/about"
  def result_path(slug), do: "/updates/#{slug}"
end
