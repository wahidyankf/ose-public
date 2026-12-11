---
description: Never use !important (with one documented, currently-necessary exception involving rehype-pretty-code inline styles), and @apply only inside @layer base
when_to_use: Use when tempted to reach for !important or @apply outside a base-layer reset.
---

# !important and @apply Rules

## No `!important`

Never use `!important`. Use `@layer` ordering or Tailwind modifiers for specificity control instead.

```css
/* Wrong */
.prose pre {
  background-color: #f6f8fa !important;
}

/* Correct — place outside @layer to beat Tailwind defaults */
.prose pre {
  background-color: #f6f8fa;
}
```

## No `@apply` Outside `@layer base`

Use `@apply` only inside `@layer base` for base/reset styles. Using `@apply` inside component styles defeats the utility-first approach and creates hidden CSS dependencies.

```css
/* Correct — @apply inside @layer base */
@layer base {
  body {
    @apply bg-background text-foreground;
  }
}

/* Wrong — @apply in component styles */
.my-button {
  @apply rounded-lg bg-primary px-4 py-2 text-white;
}
```
