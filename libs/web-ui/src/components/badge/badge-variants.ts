import { cva } from "class-variance-authority";

export const badgeVariants = cva("inline-flex items-center font-bold uppercase tracking-wide rounded-full", {
  variants: {
    variant: {
      default: "bg-[var(--hue-color)] text-white",
      outline: "border border-[var(--hue-border)] bg-[var(--hue-wash)] text-[var(--hue-ink)]",
      secondary: "bg-secondary text-secondary-foreground",
      destructive: "bg-destructive text-white",
    },
    size: {
      sm: "text-[11px] px-2 py-0.5 gap-1",
      md: "text-[13px] px-2.5 py-1 gap-1.5",
    },
  },
  defaultVariants: { variant: "default", size: "sm" },
});
