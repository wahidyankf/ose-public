import type { JSX } from "react/jsx-runtime";
import { Icon } from "#ui/components/icon/icon";
import { ICON_NAMES } from "#ui/components/icon/icon-names";
import { CodeBlock } from "#ui/primitives/code-block/code-block";
import { CopyButton } from "#ui/primitives/code-block/copy-button";
import { ResizablePanel } from "#ui/primitives/resizable-panel/resizable-panel";
import type { HarnessState } from "./harness-state";
import { PANEL_CONTENT } from "./harness-helpers";

export function renderIconSetCase(): JSX.Element {
  return (
    <div data-icon-count={ICON_NAMES.length}>
      {ICON_NAMES.map((name) => (
        <Icon key={name} name={name} aria-label={name} />
      ))}
    </div>
  );
}

export function renderIconCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  return <Icon name={parameters.get("name") ?? "home"} aria-label={parameters.get("ariaLabel") ?? undefined} />;
}

export function renderCopyButtonCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  return (
    <CopyButton
      value={parameters.get("value") ?? "copy value"}
      copyLabel={parameters.get("copyLabel") ?? undefined}
      resetMs={Number(parameters.get("resetMs") ?? "2000")}
    />
  );
}

export function renderCodeBlockCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  const code =
    parameters.get("multiline") === "true"
      ? "const one = 1; // first\nconst two = 2; // second\none + two; // total"
      : "npm install";
  return (
    <CodeBlock code={code} resetMs={300}>
      <pre data-testid="highlighted-code" className="overflow-x-auto">
        <code>{code}</code>
      </pre>
    </CodeBlock>
  );
}

export function renderResizablePanelCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  return (
    <ResizablePanel
      storageKey="bdd-resizable-panel"
      defaultWidth={Number(parameters.get("width") ?? "250")}
      minPct={15}
      maxPct={35}
      viewportPx={1000}
      handleAriaLabel={parameters.get("handleLabel") ?? undefined}
      keyboardStep={Number(parameters.get("keyboardStep") ?? "10")}
    >
      <div>{PANEL_CONTENT}</div>
    </ResizablePanel>
  );
}
