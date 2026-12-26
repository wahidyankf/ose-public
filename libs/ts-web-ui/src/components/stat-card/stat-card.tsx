import type { ReactElement } from "react";
import type { HueName } from "#ui/components/hue-picker/hues";
import { InfoTip } from "#ui/components/info-tip";
import { Icon } from "#ui/components/icon";

export interface StatCardProps {
  label: string;
  value: string | number;
  unit: string;
  hue: HueName;
  icon: string;
  info?: string;
}

function renderStatIcon(hue: HueName, icon: string): ReactElement {
  return (
    <div
      style={{ backgroundColor: `var(--hue-${hue})` }}
      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl text-white"
    >
      <Icon name={icon} size={20} />
    </div>
  );
}

export function StatCard({ label, value, unit, hue, icon, info }: Readonly<StatCardProps>): ReactElement {
  return (
    <div className="flex min-h-[96px] flex-col gap-2 rounded-[20px] border bg-card p-3.5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        {renderStatIcon(hue, icon)}
        {info !== undefined && info !== "" && <InfoTip title={label} text={info} />}
      </div>
      <div>
        <span className="font-mono text-2xl leading-none font-extrabold tracking-tight">{value}</span>
        <span className="ml-1 font-sans text-[13px] font-bold text-muted-foreground">{unit}</span>
      </div>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
