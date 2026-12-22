import type { JSX } from "react/jsx-runtime";
import type { HarnessState } from "./harness-state";
import { CommandCase } from "./command-case";
import { TableCase } from "./table-case";
import { TooltipCase } from "./tooltip-case";

export function renderCommandCase(state: Readonly<HarnessState>): JSX.Element {
  const handlePick = (item: string): void => {
    state.setEvent(item);
  };
  return <CommandCase event={state.event} onPick={handlePick} />;
}

export function renderTooltipCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  return <TooltipCase label={parameters.get("label") ?? "Save"} tooltip={parameters.get("tooltip") ?? "Save draft"} />;
}

export function renderTableCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  return (
    <TableCase
      caption={parameters.get("caption") ?? "Invoices"}
      header={parameters.get("header") ?? "Invoice"}
      cell={parameters.get("cell") ?? "INV-001"}
    />
  );
}
