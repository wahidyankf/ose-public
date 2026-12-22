import type { JSX } from "react/jsx-runtime";
import { useState } from "react";
import type { HueName } from "#ui/index";
import { query, initialHarnessHue } from "./harness-helpers";
import type { HarnessState } from "./harness-state";
import {
  renderEmptyCase,
  renderAlertCase,
  renderAppHeaderCase,
  renderBadgeCase,
  renderButtonCase,
  renderCardCase,
  renderDialogTriggerCase,
  renderDialogOpenCase,
  renderHuesCase,
  renderHuePickerCase,
  renderIconSetCase,
  renderIconCase,
  renderInfoTipCase,
  renderInputCase,
  renderLabelCase,
  renderProgressRingCase,
  renderSheetCase,
  renderSideNavCase,
  renderStatCardCase,
  renderTabBarCase,
  renderTextareaCase,
  renderToggleCase,
  renderCopyButtonCase,
  renderCodeBlockCase,
  renderResizablePanelCase,
  renderCommandCase,
  renderDropdownMenuCase,
  renderDropdownOptionsCase,
  renderTabsCase,
  renderTooltipCase,
  renderScrollAreaCase,
  renderSeparatorCase,
  renderTableCase,
  renderHighlightCase,
  renderScrollToTopCase,
  renderSearchCase,
  renderThemeToggleCase,
} from "./cases";

const CASE_RENDERERS: Readonly<Record<string, (state: Readonly<HarnessState>) => JSX.Element>> = {
  empty: renderEmptyCase,
  alert: renderAlertCase,
  "app-header": renderAppHeaderCase,
  badge: renderBadgeCase,
  button: renderButtonCase,
  card: renderCardCase,
  "dialog-trigger": renderDialogTriggerCase,
  "dialog-open": renderDialogOpenCase,
  hues: renderHuesCase,
  "hue-picker": renderHuePickerCase,
  "icon-set": renderIconSetCase,
  icon: renderIconCase,
  "info-tip": renderInfoTipCase,
  input: renderInputCase,
  label: renderLabelCase,
  "progress-ring": renderProgressRingCase,
  sheet: renderSheetCase,
  "side-nav": renderSideNavCase,
  "stat-card": renderStatCardCase,
  "tab-bar": renderTabBarCase,
  textarea: renderTextareaCase,
  toggle: renderToggleCase,
  "copy-button": renderCopyButtonCase,
  "code-block": renderCodeBlockCase,
  "resizable-panel": renderResizablePanelCase,
  command: renderCommandCase,
  "dropdown-menu": renderDropdownMenuCase,
  "dropdown-options": renderDropdownOptionsCase,
  tabs: renderTabsCase,
  tooltip: renderTooltipCase,
  "scroll-area": renderScrollAreaCase,
  separator: renderSeparatorCase,
  table: renderTableCase,
  highlight: renderHighlightCase,
  "scroll-to-top": renderScrollToTopCase,
  search: renderSearchCase,
  "theme-toggle": renderThemeToggleCase,
};

export function BddHarness(): JSX.Element {
  const parameters = query();
  const caseName = parameters.get("case") ?? "empty";
  const [event, setEvent] = useState("");
  const [hue, setHue] = useState<HueName>(initialHarnessHue(caseName, parameters.get("value")));
  const [toggleValue, setToggleValue] = useState(parameters.get("value") === "true");
  const [textareaValue, setTextareaValue] = useState("");
  const [sheetVisible, setSheetVisible] = useState(true);
  const [typedValues, setTypedValues] = useState<string[]>([]);
  const state: Readonly<HarnessState> = {
    parameters,
    caseName,
    event,
    setEvent,
    hue,
    setHue,
    toggleValue,
    setToggleValue,
    textareaValue,
    setTextareaValue,
    sheetVisible,
    setSheetVisible,
    typedValues,
    setTypedValues,
  };
  const render = CASE_RENDERERS[caseName];
  if (render === undefined) {
    throw new Error(`Unknown BDD harness case: ${caseName}`);
  }
  return render(state);
}
