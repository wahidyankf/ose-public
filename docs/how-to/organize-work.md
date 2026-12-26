---
title: "How to Organize Your Work"
description: Choose between permanent documentation in docs/ and Project Plans kept outside this repository
category: how-to
tags:
  - workflow
  - organization
  - best-practices
  - folders
created: 2025-11-24
---

# How to Organize Your Work

## Problem

You're starting new work and need to know: **Where should I put this?** Should it go in `docs/` or in a Project Plan?

This guide helps you choose the right location based on the type and lifecycle of your work.

Project Plans live outside this repository. This repository keeps permanent documentation in `docs/`, so this guide
covers that side and says when a Project Plan is the right home.

## Quick Decision Tree

%% Color palette: Blue #0173B2, Orange #DE8F05, Purple #CC78BC
%% All colors are color-blind friendly and meet WCAG AA contrast standards

```mermaid
flowchart TD
    accTitle: Quick Decision Tree
    accDescr: New work leads to a question about permanent documentation. Yes leads to four documentation types under docs; No leads to a Project Plan, which lives outside this repository.
    Start([New Work]) --> Q3{Is this permanent<br/>documentation?}
    Q3 -->|Yes| Q4{What type?}
    Q4 -->|Learning| Tutorial[docs/tutorials/]
    Q4 -->|Problem-solving| HowTo[docs/how-to/]
    Q4 -->|Reference| Reference[docs/reference/]
    Q4 -->|Conceptual| Explanation[docs/explanation/]
    Q3 -->|No| Plan[Project Plan]

    classDef orange fill:#DE8F05,stroke:#000000,color:#000000
    classDef purple fill:#CC78BC,stroke:#000000,color:#000000
    class Plan orange
    class Tutorial,HowTo,Reference,Explanation purple
    classDef default fill:#0173B2,stroke:#000000,color:#FFFFFF
```

## The Two Places for Work

### docs/ - Permanent Documentation

**Purpose:** Long-term, structured documentation using the [Diátaxis framework](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/conventions/structure/diataxis-framework.md)

**Key Characteristics:**

- **Lifecycle:** Permanent, evolves over time
- **Structure:** Four categories (tutorials, how-to, reference, explanation)
- **File Naming:** Kebab-case filenames describing the content
- **Diagram Format:** Mermaid
- **Audience:** Anyone who needs to understand, learn, or reference the project

**Subfolders:**

- `tutorials/` - Learning-oriented step-by-step guides
- `how-to/` - Problem-solving guides (like this one!)
- `reference/` - Technical reference material
- `explanation/` - Conceptual understanding

### Project Plans - Outside This Repository

**Purpose:** Temporary planning and tracking for a time-bound project

**Key Characteristics:**

- **Lifecycle:** Temporary, moves through planned, active, and finished stages, then is archived
- **Location:** Outside this repository. This repository holds no plan folders.
- **Audience:** Project team, stakeholders tracking progress

This guide does not describe plan contents. Each Project Plan follows its own convention.

## When to Use Each Place

### Use a Project Plan when you're

✅ **Planning a feature** - Structured project with requirements and timeline
✅ **Organizing a sprint** - Time-boxed work with deliverables
✅ **Designing a system** - Technical planning with architecture decisions still in flux
✅ **Tracking a project** - Work that moves from planned to active to finished
✅ **Managing initiatives** - Strategic projects with clear outcomes

**Example:** "I want to plan the monorepo migration" → a Project Plan, kept outside this repository

### Use docs/ when you're

✅ **Writing a tutorial** - Teaching someone how to use something
✅ **Creating a how-to guide** - Solving a specific problem
✅ **Documenting APIs** - Reference material for developers
✅ **Explaining concepts** - Conceptual understanding of the system
✅ **Establishing conventions** - Project standards and guidelines
✅ **Recording decisions** - Architectural decision records (ADRs)

**Example:** "I want to document our authentication system" → `docs/explanation/ex-sys__authentication.md`

## Common Workflows

### Workflow 1: Finished Project → Permanent Docs

**Scenario:** A project is complete, and its lasting knowledge should stay in the repository.

**Steps:**

1. **Identify what needs permanent documentation**

   - System architecture → `docs/explanation/`
   - Setup instructions → `docs/how-to/`
   - API specifications → `docs/reference/`

2. **Write the documents** following the [Diátaxis framework](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/conventions/structure/diataxis-framework.md)

3. **Link the Project Plan to them** by their public URLs, then archive the Project Plan where it lives

### Workflow 2: Documentation Pattern

**Scenario:** You want to document a new coding convention.

**Steps:**

1. **Create a formal doc in docs/explanation/**

   ```
   docs/explanation/new-topic.md
   ```

   - Write the explanation
   - Include examples and rationale
   - Follow the [Diátaxis framework](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/conventions/structure/diataxis-framework.md)

## Quick Reference Table

| If you're doing...                         | Use...                                 | Example                                        |
| ------------------------------------------ | -------------------------------------- | ---------------------------------------------- |
| Idea briefs (two-pagers)                   | Outside this repository                | Pre-planning capture of a potential project    |
| Planning a feature                         | Project Plan (outside this repository) | Requirements and timeline for one feature      |
| Sprint planning                            | Project Plan (outside this repository) | One plan per sprint goal                       |
| Project roadmap (current work)             | Project Plan (outside this repository) | Several plans in flight at once                |
| Writing a tutorial                         | `docs/tutorials/`                      | `getting-started.md`                           |
| Creating a how-to guide                    | `docs/how-to/`                         | `add-new-app.md`                               |
| Documenting reference material             | `docs/reference/`                      | `monorepo-structure.md`                        |
| Explaining a concept                       | `docs/explanation/`                    | `ai-agents.md`                                 |
| Recording project conventions              | `docs/explanation/`                    | `meta/file-naming.md`                          |
| Research documentation                     | `docs/explanation/`                    | Final decision and rationale                   |
| Technical specifications                   | Project Plan or `docs/`                | Plan if temporary, docs/ if permanent standard |
| Architecture Decision Records (ADRs)       | `docs/explanation/`                    | `ex-adr__use-postgresql.md`                    |
| Project roadmap (historical documentation) | `docs/explanation/`                    | Summary of completed work and direction        |

## Troubleshooting

### "I'm not sure if this should be temporary or permanent"

**Ask yourself:**

- Will this need to be referenced months/years from now? → `docs/`
- Is this specific to a time-bound project? → a Project Plan

**Rule of thumb:** When in doubt, plan the project in a Project Plan. When it ends, move only its lasting knowledge
into `docs/`.

### "Should this be a plan or documentation?"

**Plans are for:**

- Time-bound projects with a beginning and end
- Work that moves through planned, active, and finished stages
- Project-specific requirements and deliverables
- Temporary planning artifacts

**Documentation is for:**

- Permanent reference material
- System explanations that don't change often
- Learning resources and how-to guides
- Standards and conventions

**Example:**

- "Building the auth system" → a Project Plan (time-bound project)
- "How the auth system works" → `docs/explanation/` (permanent)
- "How to use auth in your code" → `docs/how-to/` (permanent)

### "Where do I put [specific thing]?"

**Common specific cases:**

| What                     | Where                                  | Why                                     |
| ------------------------ | -------------------------------------- | --------------------------------------- |
| Git commit history       | Git only                               | Not in this system                      |
| Code comments            | Source code                            | Not in this system                      |
| README.md (repo root)    | Repo root                              | Special file for GitHub                 |
| API schemas              | `docs/reference/`                      | Permanent reference                     |
| Architecture diagrams    | `docs/explanation/`                    | Permanent system understanding          |
| Sprint burndown charts   | Project Plan (outside this repository) | Project-specific tracking               |
| Team onboarding guide    | `docs/tutorials/`                      | Learning-oriented                       |
| Troubleshooting guide    | `docs/how-to/`                         | Problem-solving                         |
| Product requirements     | Project Plan (outside this repository) | Project planning                        |
| System requirements      | `docs/reference/`                      | Permanent specs                         |
| Idea briefs (two-pagers) | Outside this repository                | Capture of potential projects           |
| Proof of concept         | Project Plan (outside this repository) | Structured exploration with deliverable |
| Research findings        | `docs/explanation/`                    | Permanent knowledge                     |

## Related Documentation

- [Diátaxis Framework](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/conventions/structure/diataxis-framework.md) - Understanding the four documentation types
- [File Naming Convention](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/conventions/structure/file-naming.md) - How to name files in `docs/`
- [Diagram and Schema Convention](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/conventions/formatting/diagrams.md) - When to use Mermaid vs ASCII art
- [Monorepo Structure](../reference/monorepo-structure.md) - Overview of the repository layout

---

**Last Updated:** 2026-12-26
