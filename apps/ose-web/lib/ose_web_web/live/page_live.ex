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

  @doc "The static landing content the hero renders."
  @spec home_data() :: %{title: String.t(), mission: String.t()}
  def home_data do
    %{
      title: "Open Sharia Enterprise Platform",
      mission:
        "Open enterprise software the halal way: a Sharia-compliant monorepo for the community."
    }
  end

  @doc "The about page from `store`."
  @spec about_page(OseWeb.Content.Ports.Store.handle()) :: OseWeb.Content.Domain.Page.t() | nil
  def about_page(store \\ OseWeb.Content.store()) do
    OseWeb.Content.get_page("about", store)
  end

  @doc "Published updates, newest first, from `store`."
  @spec updates_list(OseWeb.Content.Ports.Store.handle(), boolean()) :: [
          OseWeb.Content.Domain.Page.t()
        ]
  def updates_list(store \\ OseWeb.Content.store(), show_drafts? \\ OseWeb.Content.show_drafts?()) do
    OseWeb.Content.list_updates(store, show_drafts?)
  end

  @doc "The update post for `slug` from `store`, or nil."
  @spec update_page(String.t(), OseWeb.Content.Ports.Store.handle()) ::
          OseWeb.Content.Domain.Page.t() | nil
  def update_page(slug, store \\ OseWeb.Content.store()) do
    OseWeb.Content.get_page(slug, store)
  end

  @doc "Search results for `query`, at most `limit`, from `source`."
  @spec search_results(String.t(), pos_integer(), OseWeb.Search.Ports.PageSource.handle() | nil) ::
          [
            OseWeb.Search.Domain.Query.result()
          ]
  def search_results(query, limit \\ 10, source \\ nil)

  def search_results("", _limit, _source), do: []

  def search_results(query, limit, nil) do
    OseWeb.Search.search(query, limit)
  end

  def search_results(query, limit, source) do
    OseWeb.Search.search(query, limit, source)
  end

  @impl true
  def mount(params, _session, socket) do
    {:ok, assign_action(socket.assigns.live_action, params, socket)}
  end

  defp assign_action(:home, _params, socket) do
    assign(socket, Map.to_list(home_data()) ++ [page_title: "OSE Platform"])
  end

  defp assign_action(:about, _params, socket) do
    assign(socket, page: about_page(), page_title: "About — OSE Platform")
  end

  defp assign_action(:updates, _params, socket) do
    assign(socket, updates: updates_list(), page_title: "Updates — OSE Platform")
  end

  defp assign_action(:update, %{"slug" => slug}, socket) do
    case update_page(slug) do
      nil -> raise OseWebWeb.NotFoundError, "no such update: #{slug}"
      post -> assign(socket, post: post, page_title: "#{post.title} — OSE Platform")
    end
  end

  defp assign_action(:search, _params, socket) do
    assign(socket, query: "", results: [], page_title: "Search — OSE Platform")
  end

  @impl true
  def handle_params(%{"q" => query}, _uri, %{assigns: %{live_action: :search}} = socket) do
    {:noreply, assign(socket, query: query, results: search_results(query))}
  end

  def handle_params(_params, _uri, socket) do
    {:noreply, socket}
  end

  @impl true
  def render(%{live_action: :home} = assigns) do
    ~H"""
    <section>
      <h1>OSE Platform</h1>
      <h2>{@title}</h2>
      <p>{@mission}</p>
      <p>
        <a href="/about">Learn More</a>
        <a href="https://github.com/wahidyankf/ose-public">GitHub</a>
      </p>
      <p>
        <a href="https://github.com/wahidyankf/ose-public" aria-label="GitHub">GitHub</a>
        <a href="/feed.xml" aria-label="RSS feed">RSS</a>
      </p>
    </section>
    """
  end

  def render(%{live_action: :about} = assigns) do
    ~H"""
    <article>
      <%= if @page do %>
        <h1>{@page.title}</h1>
        <%= for heading <- @page.headings do %>
          <h2>{heading}</h2>
        <% end %>
        <div>{Phoenix.HTML.raw(@page.html)}</div>
      <% else %>
        <h1>About</h1>
        <p>Missing content.</p>
      <% end %>
    </article>
    """
  end

  def render(%{live_action: :updates} = assigns) do
    ~H"""
    <section>
      <h1>Updates</h1>
      <ul>
        <%= for update <- @updates do %>
          <li>
            <a href={"/updates/#{update.slug}"}>{update.title}</a>
            <time>{update.date && DateTime.to_date(update.date)}</time>
            <p>{update.summary}</p>
          </li>
        <% end %>
      </ul>
    </section>
    """
  end

  def render(%{live_action: :update} = assigns) do
    ~H"""
    <article>
      <h1>{@post.title}</h1>
      <time>{@post.date && DateTime.to_date(@post.date)}</time>
      <div>{Phoenix.HTML.raw(@post.html)}</div>
    </article>
    """
  end

  def render(%{live_action: :search} = assigns) do
    ~H"""
    <section>
      <h1>Search</h1>
      <form method="get" action="/search">
        <input type="search" name="q" value={@query} placeholder="Search content" />
        <button type="submit">Search</button>
      </form>
      <ul>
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

  defp result_path("about"), do: "/about"
  defp result_path(slug), do: "/updates/#{slug}"
end
