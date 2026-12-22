import type { JSX } from "react";
import { CreditCard } from "lucide-react";
import { DropdownMenuItem, DropdownMenuShortcut } from "./dropdown-menu";

const BILLING_LABEL = "Billing";
const BILLING_SHORTCUT_KEY = "B";

export function DropdownStoryBillingItem(): JSX.Element {
  return (
    <DropdownMenuItem>
      <CreditCard />
      <span>{BILLING_LABEL}</span>
      <DropdownMenuShortcut>{BILLING_SHORTCUT_KEY}</DropdownMenuShortcut>
    </DropdownMenuItem>
  );
}
