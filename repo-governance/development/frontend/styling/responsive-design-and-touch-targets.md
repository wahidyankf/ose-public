---
description: Mobile-first breakpoints (375px/768px/1280px), container queries for component-relative layout, the 44×44px minimum tap target for mobile viewports and coarse pointers, and layout invariants asserted by geometry tests
when_to_use: Use when building any responsive layout, sizing an interactive element for mobile or touch, or writing a test that asserts layout.
---

# Responsive Design and Touch Targets

## Responsive Design — Mobile-First

Start with mobile styles (no breakpoint prefix) and layer larger screens with `md:` and `lg:`.

**Standard breakpoints:**

| Prefix | Min-width | Target  |
| ------ | --------- | ------- |
| (none) | 375px     | Mobile  |
| `md:`  | 768px     | Tablet  |
| `lg:`  | 1280px    | Desktop |

```tsx
/* Correct — mobile-first */
<div className="flex flex-col gap-4 md:flex-row md:gap-6 lg:gap-8">

/* Wrong — desktop-first (requires max-width overrides) */
<div className="flex flex-row gap-8 max-md:flex-col">
```

All components must render correctly at all three breakpoints. Test on a 375px viewport before considering a component complete.

**Prefer container queries** when a component's layout depends on the space available to it rather than the viewport width:

```tsx
<div className="@container">
  <div className="flex flex-col @md:flex-row">{/* Layout adapts to container width, not screen width */}</div>
</div>
```

## Touch Targets

Interactive elements (buttons, links, form controls) must have a minimum tap target of 44×44px on mobile viewports, per the [Accessibility First](../../../principles/content/accessibility-first.md) principle.

```tsx
/* Correct — explicit minimum size */
<button className="min-h-[44px] min-w-[44px] px-4 py-2">
  Submit
</button>

/* Correct — padding produces a large enough target */
<a className="block px-4 py-3 text-sm">
  Navigation link
</a>
```

Verify touch target sizes at the 375px breakpoint.

A coarse pointer, such as a touch screen, takes the 44×44px minimum at every width, so no breakpoint lowers it. The mobile size applies at the viewport width that [Form Inputs and Hit Targets](../accessibility/form-inputs-and-hit-targets.md) records.

### Layout Invariants Are Measured

Three layout invariants hold at every supported viewport: every interactive control meets the touch-target minimum above; no element widens the page beyond its viewport; and on a short viewport, such as one shortened by a soft keyboard or a landscape phone, the scrolling area fits the height budget its view declares, so persistent controls stay visible.

Each invariant is asserted by a deterministic geometry test. The test measures rendered boxes at fixed viewports, through helpers shared by every surface, and fails when a box breaks the invariant. The fixed viewports include a short portrait viewport, sized for a soft keyboard, and a landscape viewport. Manual inspection alone never accepts these invariants. It may add evidence, but a passing look does not replace a measurement.

The tested state is the worst content a surface can hold, such as the maximum number of attachments with stacked messages. A layout that fits one short message can overflow once messages stack, so a test over a typical example proves less than it appears to.

This section adapts the `ose-rules` rule at catalog head `c8434497b9e67d2bbda7dc3f74398320ace02a35`, which this repository adopts by explicit copy.
