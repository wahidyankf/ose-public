import type { ComponentProps, JSX } from "react";
import type { VariantProps } from "class-variance-authority";
import { cn } from "#ui/utils/cn";
import { alertVariants } from "./alert-variants";

/** CVA variant config for Alert. Provides `variant` (default, destructive) axis. */

/**
 * Accessible alert banner for status messages, warnings, and errors.
 * @param {ComponentProps<"div"> & VariantProps<typeof alertVariants>} props - Attributes and content forwarded to the alert container.
 * @param {(ComponentProps<"div"> & VariantProps<typeof alertVariants>)["className"]} props.className - Classes merged with the selected alert variant's styles.
 * @param {(ComponentProps<"div"> & VariantProps<typeof alertVariants>)["variant"]} props.variant - The default or destructive appearance.
 * @returns {JSX.Element} A div with the alert role and a data attribute identifying its variant.
 * @example
 * <Alert variant="destructive"><AlertTitle>Error</AlertTitle><AlertDescription>Something went wrong.</AlertDescription></Alert>
 */
function Alert({
  className,
  variant,
  ...props
}: ComponentProps<"div"> & VariantProps<typeof alertVariants>): JSX.Element {
  return (
    <div
      data-slot="alert"
      data-variant={variant ?? "default"}
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Alert };

export { AlertTitle } from "./alert-title";
export { AlertDescription } from "./alert-description";
