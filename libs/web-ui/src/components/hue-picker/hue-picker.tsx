"use client";

import type { ReactElement } from "react";

import { cn } from "#ui/utils/cn";
import { HUES } from "./hues";
import type { HueName } from "./hues";

export interface HuePickerProps {
  value: HueName;
  onChange: (hue: HueName) => void;
}

export function HuePicker({ value, onChange }: Readonly<HuePickerProps>): ReactElement {
  return (
    <div className="flex gap-2">
      {HUES.map((hue) => (
        <button
          key={hue}
          type="button"
          onClick={() => {
            onChange(hue);
          }}
          aria-label={hue}
          aria-pressed={value === hue}
          style={{ backgroundColor: `var(--hue-${hue})` }}
          className={cn(
            "h-8 w-8 cursor-pointer rounded-[10px] transition-all",
            value === hue && "outline outline-[3px] outline-offset-2 outline-[var(--color-foreground)]",
          )}
        />
      ))}
    </div>
  );
}
