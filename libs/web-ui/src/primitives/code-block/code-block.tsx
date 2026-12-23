"use client";

import type { ComponentProps, JSX } from "react";

import { cn } from "#ui/utils/cn";
import { CopyButton } from "./copy-button";

export type CodeBlockProps = ComponentProps<"div"> & {
  /**
   * Raw, verbatim source text handed to the clipboard (forwarded to `CopyButton`'s `value`). Passed
   * through untouched — no trimming/normalizing — so every annotation and newline survives the copy.
   */
  readonly code: string;
  /** Forwarded to `CopyButton`'s `copyLabel` (localized by consuming apps). */
  readonly copyLabel?: string;
  /** Forwarded to `CopyButton`'s `copiedLabel` (localized by consuming apps). */
  readonly copiedLabel?: string;
  /** Forwarded to `CopyButton`'s `errorLabel` (localized by consuming apps). */
  readonly errorLabel?: string;
  /** Forwarded to `CopyButton`'s `resetMs` — how long the success state persists. Defaults to 2000ms. */
  readonly resetMs?: number;
};

/**
 * Layout composer for the code-block use case. Wraps the app's already-highlighted `<pre>`/figure
 * subtree in a `group relative` container that establishes its **own** positioning context (never
 * relying on app CSS), then overlays the `CopyButton` at the top-right — outside the scrolling
 * `<pre>` so the control is never clipped by `overflow-x: auto`. The button carries a subtle resting
 * affordance (`opacity-60`) so it's discoverable at rest, deepens to full on hover, is always shown
 * on `focus-visible`/`focus-within`, and always visible where the pointer can't hover
 * (`@media (hover: none)`), so it's never stranded from touch, keyboard, or AT. `scroll-mt-16` keeps
 * the top-right control clear of a sticky site header when a block is scrolled/anchored to the top.
 * @param {CodeBlockProps} props - The code, copy configuration and wrapper div attributes.
 * @param {(CodeBlockProps)["code"]} props.code - Plain text to copy, independent of the highlighted markup.
 * @param {(CodeBlockProps)["copyLabel"]} props.copyLabel - Optional initial accessible label for the copy control.
 * @param {(CodeBlockProps)["copiedLabel"]} props.copiedLabel - Optional accessible label after copying succeeds.
 * @param {(CodeBlockProps)["errorLabel"]} props.errorLabel - Optional accessible label after copying fails.
 * @param {(CodeBlockProps)["resetMs"]} props.resetMs - Optional feedback duration in milliseconds.
 * @param {(CodeBlockProps)["className"]} props.className - Classes merged with the wrapper's positioning styles.
 * @param {(CodeBlockProps)["children"]} props.children - The visible, already-rendered code markup.
 * @returns {JSX.Element} A positioned code wrapper containing that markup and the copy control.
 */
function CodeBlock({
  code,
  copyLabel,
  copiedLabel,
  errorLabel,
  resetMs,
  className,
  children,
  ...props
}: CodeBlockProps): JSX.Element {
  return (
    <div data-slot="code-block" className={cn("group relative scroll-mt-16", className)} {...props}>
      {children}
      <CopyButton
        value={code}
        copyLabel={copyLabel}
        copiedLabel={copiedLabel}
        errorLabel={errorLabel}
        resetMs={resetMs}
        // `transition` (not `transition-opacity`) so the merged single transition-property animates
        // BOTH the opacity reveal and the CopyButton's own color/background changes — tailwind-merge
        // collapses all `transition-*` utilities to one, so a narrower value here would silently drop
        // the color transition the button authored.
        className="absolute top-2 right-2 opacity-60 transition group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      />
    </div>
  );
}

export { CodeBlock };
