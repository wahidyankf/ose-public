import type { ComponentProps, JSX } from "react";

import { cn } from "#ui/utils/cn";

/**
 * Styled text input that forwards all native `<input>` props. Includes focus ring, error, and disabled states.
 * @param {ComponentProps<"input">} props - Native input attributes forwarded to the rendered control.
 * @param {(ComponentProps<"input">)["className"]} props.className - Classes merged with the fixed input styles.
 * @param {(ComponentProps<"input">)["type"]} props.type - The native input type controlling its browser behavior.
 * @returns {JSX.Element} The styled native input element.
 * @example
 * <Input type="email" placeholder="you@example.com" />
 */
function Input({ className, type, ...props }: ComponentProps<"input">): JSX.Element {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30",
        "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
