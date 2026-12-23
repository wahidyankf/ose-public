"use client";

import type { JSX } from "react";
import { Icon } from "#ui/components/icon";
import { cn } from "#ui/utils/cn";

export interface TabItem {
  id: string;
  label: string;
  icon: string;
}

export interface TabBarProps {
  readonly tabs: readonly Readonly<TabItem>[];
  readonly current: string;
  readonly onChange: (id: string) => void;
}

export function TabBar({ tabs, current, onChange }: TabBarProps): JSX.Element {
  return (
    <div
      role="tablist"
      className="flex h-[60px] flex-row border-t bg-card"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0)" }}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={current === tab.id}
          onClick={() => {
            onChange(tab.id);
          }}
          className={cn(
            "flex min-h-[48px] flex-1 flex-col items-center justify-center gap-[3px]",
            current === tab.id ? "font-bold text-[var(--hue-teal)]" : "font-medium text-muted-foreground",
          )}
        >
          <Icon name={tab.icon} size={20} />
          <span className="text-[10px]">{tab.label}</span>
        </button>
      ))}
    </div>
  );
}
