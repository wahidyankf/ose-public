---
description: No inline style={} props (except temporary migrations), automatic Tailwind class sorting via oxfmt Tailwind class sorting, and defensive CSS patterns that prevent layout breakage
when_to_use: Use when tempted to add an inline style prop, when Tailwind classes appear unsorted after save, or when a layout risks content overflow.
---

# Inline Styles, Class Ordering, and Defensive CSS

## No Inline `style={}` Props

Use Tailwind utilities instead of inline styles. Inline styles bypass the design token system and `oxfmt Tailwind class sorting` ordering.

```tsx
/* Wrong */
<div style={{ padding: "1rem", backgroundColor: "var(--card)" }}>

/* Correct */
<div className="bg-card p-4">
```

**Exception**: Apps migrating from a non-Tailwind baseline may use inline styles temporarily. Remove them before the migration is complete.

## Class Ordering

Use oxfmt's Tailwind CSS class sorting option, `sortTailwindcss`, with the stylesheet for the applicable
Tailwind v4 project. Its `stylesheet` path is relative to the oxfmt configuration. Verify that each project's
configured stylesheet produces the canonical class order. The applicable format gate enforces the ordering.

## Defensive CSS Patterns

Apply these patterns proactively to prevent layout breakage:

```tsx
/* Prevent content bleed from overflowing children */
<section className="overflow-hidden">

/* Prevent flex children from expanding past their container */
<div className="flex min-w-0 gap-4">
  <span className="min-w-0 truncate">Long title that might overflow</span>
</div>

/* Single-line text overflow with ellipsis */
<p className="truncate">Long text</p>

/* User-generated content that may contain long words or URLs */
<p className="break-words">User content here</p>
```
