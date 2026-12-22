"use client";

import { useInfoTipOpen } from "./use-info-tip-open";
import type { JSX } from "react";
import { Sheet } from "#ui/components/sheet";
import { Button } from "#ui/components/button";
import { cn } from "#ui/utils/cn";

const INFO_GLYPH = "i";
const DISMISS_LABEL = "Got it";

export interface InfoTipProps {
  readonly title: string;
  readonly text: string;
}

export function InfoTip({ title, text }: InfoTipProps): JSX.Element {
  const [open, setOpen] = useInfoTipOpen();

  return (
    <>
      <button
        type="button"
        aria-label={title}
        onClick={() => {
          setOpen(true);
        }}
        className={cn(
          "inline-flex h-5 w-5 items-center justify-center rounded-full bg-secondary text-xs text-muted-foreground hover:bg-[var(--hue-sky-wash)]",
        )}
      >
        {INFO_GLYPH}
      </button>
      {open && (
        <Sheet
          title={title}
          onClose={() => {
            setOpen(false);
          }}
        >
          <p>{text}</p>
          <Button
            variant="outline"
            onClick={() => {
              setOpen(false);
            }}
            className="mt-4 w-full"
          >
            {DISMISS_LABEL}
          </Button>
        </Sheet>
      )}
    </>
  );
}
