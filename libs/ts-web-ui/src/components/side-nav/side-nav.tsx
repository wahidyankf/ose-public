"use client";

import type { JSX } from "react";
import type { HueName } from "#ui/components/hue-picker/hues";
import type { TabItem } from "#ui/components/tab-bar";
import { Icon } from "#ui/components/icon";
import { SideNavBrandMark } from "./side-nav-brand-mark";
import { cn } from "#ui/utils/cn";

export interface SideNavBrand {
  name: string;
  icon: string;
  hue: HueName;
}

export interface SideNavProps {
  readonly brand: Readonly<SideNavBrand>;
  readonly tabs: readonly Readonly<TabItem>[];
  readonly current: string;
  readonly onChange: (id: string) => void;
}

export function SideNav({ brand, tabs, current, onChange }: SideNavProps): JSX.Element {
  return (
    <nav role="navigation" aria-label={brand.name} className="flex w-[220px] flex-col gap-0.5 border-r bg-card p-5">
      <button
        type="button"
        onClick={() => {
          onChange("home");
        }}
        className="mb-4 flex items-center gap-3 text-left"
      >
        <SideNavBrandMark hue={brand.hue} icon={brand.icon} />
        <span className="text-sm font-bold">{brand.name}</span>
      </button>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-current={current === tab.id ? "page" : undefined}
          onClick={() => {
            onChange(tab.id);
          }}
          className={cn(
            "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm",
            current === tab.id
              ? "bg-[var(--hue-teal-wash)] font-bold text-[var(--hue-teal-ink)]"
              : "bg-transparent font-medium text-foreground",
          )}
        >
          <Icon name={tab.icon} size={18} />
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
