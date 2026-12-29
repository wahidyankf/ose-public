defmodule OseWeb.Test.Fixtures do
  @moduledoc """
  Shared in-memory pages for unit proof: the about page, two published
  updates, and one draft. No files, no environment, no clock.
  """

  alias OseWeb.Content.Domain.FrontMatter
  alias OseWeb.Content.Domain.Page

  @doc "The about page every test observes."
  @spec about() :: Page.t()
  def about do
    %Page{
      slug: "about",
      title: "About OSE Platform",
      date: nil,
      summary:
        "Learn about the Open Sharia Enterprise Platform - an open-source (MIT) Sharia-compliant enterprise solutions platform",
      tags: [],
      draft: false,
      html: "<h1>About OSE Platform</h1><p>Mission body.</p>",
      body: FrontMatter.body_tree("# About OSE Platform\n\nMission body.\n"),
      headings: ["Mission", "Principles"],
      update: false
    }
  end

  @doc "Two published updates plus one draft, deliberately unsorted."
  @spec updates() :: [Page.t()]
  def updates do
    [
      %Page{
        slug: "2026-02-04-phase-1",
        title: "Phase 1 End",
        date: ~U[2026-02-04 00:00:00Z],
        summary: "Phase one closes with the compliance pipeline.",
        tags: ["phase", "compliance"],
        draft: false,
        html: "<h1>Phase 1 End</h1><p>Compliance pipeline ships.</p>",
        body: FrontMatter.body_tree("# Phase 1 End\n\nCompliance pipeline ships.\n"),
        headings: ["Phase 1 End"],
        update: true
      },
      %Page{
        slug: "2026-02-06-phase-2",
        title: "Phase 2 End",
        date: ~U[2026-02-06 00:00:00Z],
        summary: "Phase two closes with the enterprise search milestone.",
        tags: ["phase", "enterprise"],
        draft: false,
        html: "<h1>Phase 2 End</h1><p>Enterprise search ships.</p>",
        body: FrontMatter.body_tree("# Phase 2 End\n\nEnterprise search ships.\n"),
        headings: ["Phase 2 End"],
        update: true
      },
      %Page{
        slug: "2026-02-09-draft",
        title: "Draft Post",
        date: ~U[2026-02-09 00:00:00Z],
        summary: "An unpublished draft.",
        tags: ["draft"],
        draft: true,
        html: "<h1>Draft Post</h1><p>Unpublished.</p>",
        body: FrontMatter.body_tree("# Draft Post\n\nUnpublished.\n"),
        headings: ["Draft Post"],
        update: true
      }
    ]
  end

  @doc "Published updates only, newest first."
  @spec published_updates() :: [Page.t()]
  def published_updates do
    updates()
    |> Enum.reject(& &1.draft)
    |> Enum.sort_by(&DateTime.to_unix(&1.date), :desc)
  end
end
