import type { Dispatch, SetStateAction } from "react";
import type { HueName } from "#ui/index";

/** The state the BDD harness cases read and write. */
export interface HarnessState {
  readonly parameters: URLSearchParams;
  readonly event: string;
  readonly setEvent: Dispatch<SetStateAction<string>>;
  readonly hue: HueName;
  readonly setHue: Dispatch<SetStateAction<HueName>>;
  readonly toggleValue: boolean;
  readonly setToggleValue: Dispatch<SetStateAction<boolean>>;
  readonly textareaValue: string;
  readonly setTextareaValue: Dispatch<SetStateAction<string>>;
  readonly sheetVisible: boolean;
  readonly setSheetVisible: Dispatch<SetStateAction<boolean>>;
  readonly typedValues: readonly string[];
  readonly setTypedValues: Dispatch<SetStateAction<string[]>>;
  readonly caseName: string;
}
