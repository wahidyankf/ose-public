"use client";
import type { ComponentProps, JSX } from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { cn } from "#ui/utils/cn";

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: ComponentProps<typeof TabsPrimitive.Root>): JSX.Element {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      className={cn("group/tabs flex gap-2 data-[orientation=horizontal]:flex-col", className)}
      {...props}
    />
  );
}

export { Tabs };

export { TabsList } from "./tabs-list";
export { TabsTrigger } from "./tabs-trigger";
export { TabsContent } from "./tabs-content";
