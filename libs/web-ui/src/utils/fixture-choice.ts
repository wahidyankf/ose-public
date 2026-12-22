import type { Alert } from "#ui/components/alert";
import type { Badge } from "#ui/components/badge";
import type { Button } from "#ui/components/button";

type AlertVariant = NonNullable<Parameters<typeof Alert>[0]["variant"]>;
type BadgeVariant = NonNullable<Parameters<typeof Badge>[0]["variant"]>;
type BadgeSize = NonNullable<Parameters<typeof Badge>[0]["size"]>;
type ButtonVariant = NonNullable<Parameters<typeof Button>[0]["variant"]>;
type ButtonSize = NonNullable<Parameters<typeof Button>[0]["size"]>;

export const ALERT_VARIANTS: readonly AlertVariant[] = ["default", "destructive", "success", "warning", "info"];
export const BADGE_VARIANTS: readonly BadgeVariant[] = ["default", "outline", "secondary", "destructive"];
export const BADGE_SIZES: readonly BadgeSize[] = ["sm", "md"];
export const BUTTON_VARIANTS: readonly ButtonVariant[] = [
  "default",
  "destructive",
  "outline",
  "secondary",
  "ghost",
  "link",
  "teal",
  "sage",
];
export const BUTTON_SIZES: readonly ButtonSize[] = [
  "default",
  "xs",
  "sm",
  "lg",
  "icon",
  "icon-xs",
  "icon-sm",
  "icon-lg",
  "xl",
];

/**
 * Validates a required value supplied by an external scenario or story query.
 * @param {readonly T[]} choices - Values supported by the fixture's component contract.
 * @param {string | null | undefined} value - The value the caller supplied.
 * @param {string} context - The name of the fixture input for a failure message.
 * @returns {T} The matching typed value.
 */
export function requireFixtureChoice<T extends string>(
  choices: readonly T[],
  value: string | null | undefined,
  context: string,
): T {
  const selected = choices.find((choice) => choice === value);
  if (selected === undefined) {
    throw new TypeError(`Unsupported ${context}: ${String(value)}`);
  }
  return selected;
}

/**
 * Preserves a missing query value while validating an explicitly supplied choice.
 * @param {readonly T[]} choices - Values supported by the fixture's component contract.
 * @param {string | null} value - The query value or null when absent.
 * @param {string} context - The name of the fixture input for a failure message.
 * @returns {T | null} The matching typed value or the original absence.
 */
export function optionalFixtureChoice<T extends string>(
  choices: readonly T[],
  value: string | null,
  context: string,
): T | null {
  if (value === null) {
    return null;
  }
  return requireFixtureChoice(choices, value, context);
}
