import type { CSSProperties, ComponentProps, JSX } from "react";
import type { VariantProps } from "class-variance-authority";

import type { HueName } from "#ui/components/hue-picker/hues";
import { cn } from "#ui/utils/cn";
import { badgeVariants } from "./badge-variants";

type BadgeProps = ComponentProps<"span"> &
  Readonly<VariantProps<typeof badgeVariants>> & {
    readonly hue?: HueName;
  };

interface BadgeHueStyle extends CSSProperties {
  readonly "--hue-color"?: string;
  readonly "--hue-border"?: string;
  readonly "--hue-wash"?: string;
  readonly "--hue-ink"?: string;
}

function Badge({ hue, variant, size, className, style, ...props }: BadgeProps): JSX.Element {
  const hueStyle: BadgeHueStyle = hue
    ? {
        "--hue-color": `var(--hue-${hue})`,
        "--hue-border": `var(--hue-${hue})`,
        "--hue-wash": `var(--hue-${hue}-wash)`,
        "--hue-ink": `var(--hue-${hue}-ink)`,
      }
    : {};

  return (
    <span
      data-slot="badge"
      style={{ ...hueStyle, ...style }}
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Badge };
export type { BadgeProps };
