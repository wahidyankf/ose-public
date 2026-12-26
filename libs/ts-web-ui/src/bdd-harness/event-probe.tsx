import type { JSX } from "react";

export function EventProbe({ value }: Readonly<{ value: string }>): JSX.Element {
  return <output data-testid="event-probe">{value}</output>;
}
