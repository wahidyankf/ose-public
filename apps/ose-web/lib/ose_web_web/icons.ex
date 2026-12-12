defmodule OseWebWeb.Icons do
  @moduledoc """
  The inline SVG icons the site draws, in the same shapes as the Lucide icons the
  old site used (github, rss, search, sun, moon, x). Each icon is decorative: the
  control around it carries the accessible name, so the SVG is hidden from
  assistive technology.
  """

  use Phoenix.Component

  attr(:class, :string, default: "icon")

  @doc "The GitHub mark."
  @spec github_icon(map()) :: Phoenix.LiveView.Rendered.t()
  def github_icon(assigns) do
    ~H"""
    <svg class={@class} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
    """
  end

  attr(:class, :string, default: "icon")

  @doc "The feed symbol."
  @spec rss_icon(map()) :: Phoenix.LiveView.Rendered.t()
  def rss_icon(assigns) do
    ~H"""
    <svg class={@class} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <path d="M4 11a9 9 0 0 1 9 9" />
      <path d="M4 4a16 16 0 0 1 16 16" />
      <circle cx="5" cy="19" r="1" />
    </svg>
    """
  end

  attr(:class, :string, default: "icon")

  @doc "The magnifying glass."
  @spec search_icon(map()) :: Phoenix.LiveView.Rendered.t()
  def search_icon(assigns) do
    ~H"""
    <svg class={@class} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
    """
  end

  attr(:class, :string, default: "icon")

  @doc "The sun, shown while the light theme is in effect."
  @spec sun_icon(map()) :: Phoenix.LiveView.Rendered.t()
  def sun_icon(assigns) do
    ~H"""
    <svg class={@class} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
    """
  end

  attr(:class, :string, default: "icon")

  @doc "The crescent moon, shown while the dark theme is in effect."
  @spec moon_icon(map()) :: Phoenix.LiveView.Rendered.t()
  def moon_icon(assigns) do
    ~H"""
    <svg class={@class} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
    """
  end

  attr(:class, :string, default: "icon")

  @doc "The close cross."
  @spec close_icon(map()) :: Phoenix.LiveView.Rendered.t()
  def close_icon(assigns) do
    ~H"""
    <svg class={@class} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
    """
  end
end
