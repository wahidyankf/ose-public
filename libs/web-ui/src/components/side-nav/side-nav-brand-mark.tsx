import type { JSX } from "react";
import type { HueName } from "#ui/components/hue-picker/hues";
import { Icon } from "#ui/components/icon";

export function SideNavBrandMark({ hue, icon }: Readonly<{ hue: HueName; icon: string }>): JSX.Element {
  return (
    <div
      style={{ backgroundColor: `var(--hue-${hue})` }}
      className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl text-white"
    >
      <Icon name={icon} size={16} />
    </div>
  );
}
