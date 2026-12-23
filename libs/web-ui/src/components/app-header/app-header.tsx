import type { ReactElement, ReactNode } from "react";

const BACK_ARROW = "←";

export interface AppHeaderProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly onBack?: () => void;
  readonly trailing?: ReactNode;
}

export function AppHeader({ title, subtitle, onBack, trailing }: Readonly<AppHeaderProps>): ReactElement {
  const showTrailing = Boolean(trailing);

  return (
    <header className="flex items-center gap-3 px-4 py-3">
      {onBack !== undefined && (
        <button
          type="button"
          aria-label="Go back"
          onClick={onBack}
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-secondary"
        >
          {BACK_ARROW}
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-xl leading-none font-extrabold tracking-tight">{title}</h1>
        {subtitle !== undefined && subtitle !== "" && (
          <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {showTrailing ? <div className="flex-shrink-0">{trailing}</div> : trailing}
    </header>
  );
}
