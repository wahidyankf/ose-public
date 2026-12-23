import type { ClassValue } from "clsx";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merges Tailwind CSS class names, resolving conflicts via tailwind-merge and handling conditionals via clsx.
 * @param {ClassValue[]} inputs - Class names and conditional values.
 * @returns {string} Merged class names.
 * @example
 * cn("px-4 py-2", isActive && "bg-primary", className)
 */
export function cn(...inputs: readonly ClassValue[]): string {
  return twMerge(clsx(...inputs));
}
