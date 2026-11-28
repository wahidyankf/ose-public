---
description: React.ComponentProps over forwardRef, importing Radix from the unified radix-ui package, the data-slot attribute, the cn() class-merging utility, and one shared component per recurring element
when_to_use: Use when writing a new component's function signature, importing a Radix primitive, or merging class names.
---

# Component Pattern

## Use `React.ComponentProps`, Not `forwardRef`

All components use `React.ComponentProps<"element">` for prop spreading. Do NOT use `React.forwardRef` — React 19 passes refs as plain props, making `forwardRef` unnecessary.

```tsx
// Correct — React.ComponentProps, function declaration
function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  // ...
}

// Wrong — forwardRef (legacy pattern)
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    // ...
  },
);
Button.displayName = "Button";
```

## Import Radix from the Unified Package

Import all Radix primitives from `radix-ui` (the unified package), NOT from individual `@radix-ui/react-*` packages.

```tsx
// Correct — unified package
import { Slot, Dialog, DropdownMenu } from "radix-ui";

// Wrong — individual packages
import { Slot } from "@radix-ui/react-slot";
import * as Dialog from "@radix-ui/react-dialog";
```

**Note**: Always use `Slot.Root` (not bare `Slot`) when rendering the slot component. `Slot` is
imported as a namespace from the unified `radix-ui` package; `Slot.Root` is the composable element.

```tsx
// Correct
const Comp = asChild ? Slot.Root : "button";

// Wrong — bare Slot is a namespace, not a renderable element
const Comp = asChild ? Slot : "button";
```

## `data-slot` Attribute

Every component root element carries a `data-slot` attribute identifying the component part. This enables CSS selection and test targeting without relying on class names.

```tsx
<Comp data-slot="button" ... />
<div data-slot="card" ... />
<header data-slot="card-header" ... />
```

## Shared Components for Recurring Elements

A small element that recurs, such as an icon button or a dismissible inline message, is one shared component, and every feature uses it. A feature never ships its own copy, because a defect fixed in one copy remains in the others. The shared component takes its minimum size from the touch-target token in [Design Tokens](../design-tokens.md), and a test sweep checks every control on a surface against that minimum, as [Responsive Design and Touch Targets](../styling/responsive-design-and-touch-targets.md#touch-targets) requires.

## `cn()` Utility

Merge class names with `cn()` from `src/lib/utils` (or `@/lib/utils`). Always pass `className` last so consumer overrides win.

```tsx
import { cn } from "src/lib/utils";

className={cn(buttonVariants({ variant, size, className }))}
```
