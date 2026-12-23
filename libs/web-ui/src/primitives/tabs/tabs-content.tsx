"use client";
import type { ComponentProps, JSX } from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { cn } from "#ui/utils/cn";

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>): JSX.Element {
  return <TabsPrimitive.Content data-slot="tabs-content" className={cn("flex-1 outline-none", className)} {...props} />;
}
