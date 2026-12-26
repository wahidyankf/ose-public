import { cva } from "class-variance-authority";

export const alertVariants = cva(
  "relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border px-4 py-3 text-sm has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current",
  {
    variants: {
      variant: {
        default: "bg-card text-card-foreground",
        destructive:
          "bg-card text-destructive *:data-[slot=alert-description]:text-destructive/90 [&>svg]:text-current",
        success:
          "bg-[var(--hue-sage-wash)] text-[var(--hue-sage-ink)] border-[var(--hue-sage)] *:data-[slot=alert-description]:text-[var(--hue-sage-ink)]/80",
        warning:
          "bg-[var(--hue-honey-wash)] text-[var(--hue-honey-ink)] border-[var(--hue-honey)] *:data-[slot=alert-description]:text-[var(--hue-honey-ink)]/80",
        info: "bg-[var(--hue-sky-wash)] text-[var(--hue-sky-ink)] border-[var(--hue-sky)] *:data-[slot=alert-description]:text-[var(--hue-sky-ink)]/80",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);
