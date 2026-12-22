import { DropdownOptions } from "./dropdown-options";
import { SearchHarness } from "./search-harness";
import { EventProbe } from "./event-probe";
import type { JSX } from "react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  AppHeader,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  HUES,
  HuePicker,
  InfoTip,
  Input,
  Label,
  ProgressRing,
  Sheet,
  SideNav,
  StatCard,
  TabBar,
  Textarea,
  Toggle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ScrollArea,
  Separator,
  HighlightText,
  ScrollToTop,
  ThemeToggle,
} from "#ui/index";
import {
  ALERT_VARIANTS,
  BADGE_VARIANTS,
  BADGE_SIZES,
  BUTTON_VARIANTS,
  BUTTON_SIZES,
  optionalFixtureChoice,
} from "#ui/utils/fixture-choice";
import type { HarnessState } from "./harness-state";
import {
  CARD_TITLE_LABEL,
  CARD_DESCRIPTION,
  CARD_CONTENT,
  CARD_FOOTER,
  OPEN_LABEL,
  TEST_DIALOG_LABEL,
  DIALOG_VERIFICATION_CONTENT,
  EMAIL_LABEL,
  SHEET_CONTENT,
  ACCOUNT_LABEL,
  PROFILE_LABEL,
  BILLING_LABEL,
  LOG_OUT_LABEL,
  OVERVIEW_LABEL,
  DETAILS_LABEL,
  OVERVIEW_PANEL_TEXT,
  DETAILS_PANEL_TEXT,
  LONG_SCROLL_CONTENT,
  LONG_PAGE_TEXT,
  tabs,
} from "./harness-helpers";

export {
  renderIconSetCase,
  renderIconCase,
  renderCopyButtonCase,
  renderCodeBlockCase,
  renderResizablePanelCase,
} from "./cases-widgets";
export { renderCommandCase, renderTableCase, renderTooltipCase } from "./cases-composites";

export function renderEmptyCase(): JSX.Element {
  return <main aria-label="Empty verification harness" />;
}

export function renderAlertCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  const variant = optionalFixtureChoice(ALERT_VARIANTS, parameters.get("variant"), "alert variant");
  return (
    <Alert variant={variant}>
      <AlertTitle>{parameters.get("title") ?? parameters.get("content") ?? "Alert"}</AlertTitle>
      {Boolean(parameters.get("description")) && <AlertDescription>{parameters.get("description")}</AlertDescription>}
    </Alert>
  );
}

export function renderAppHeaderCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters, event, setEvent } = state;
  const withBack = parameters.get("back") === "true";
  return (
    <>
      <AppHeader
        title={parameters.get("title") ?? "Home"}
        subtitle={parameters.get("subtitle") ?? undefined}
        onBack={
          withBack
            ? () => {
                setEvent("back");
              }
            : undefined
        }
      />
      <EventProbe value={event} />
    </>
  );
}

export function renderBadgeCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  return (
    <Badge
      variant={optionalFixtureChoice(BADGE_VARIANTS, parameters.get("variant"), "badge variant") ?? "default"}
      size={optionalFixtureChoice(BADGE_SIZES, parameters.get("size"), "badge size") ?? "sm"}
      hue={optionalFixtureChoice(HUES, parameters.get("hue"), "badge hue") ?? "teal"}
    >
      {parameters.get("text") ?? "Badge"}
    </Badge>
  );
}

export function renderButtonCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  const label = parameters.get("label") ?? "Button";
  if (parameters.get("asChild") === "true") {
    return (
      <Button asChild>
        <a href={parameters.get("href") ?? "/test"}>{label}</a>
      </Button>
    );
  }
  const variant = optionalFixtureChoice(BUTTON_VARIANTS, parameters.get("variant"), "button variant");
  const size = optionalFixtureChoice(BUTTON_SIZES, parameters.get("size"), "button size");
  return (
    <Button
      variant={variant ?? "default"}
      size={size ?? "default"}
      disabled={parameters.get("disabled") === "true"}
      aria-label={parameters.get("ariaLabel") ?? undefined}
    >
      {label}
    </Button>
  );
}

export function renderCardCase(): JSX.Element {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{CARD_TITLE_LABEL}</CardTitle>
        <CardDescription>{CARD_DESCRIPTION}</CardDescription>
      </CardHeader>
      <CardContent>{CARD_CONTENT}</CardContent>
      <CardFooter>{CARD_FOOTER}</CardFooter>
    </Card>
  );
}

export function renderDialogTriggerCase(): JSX.Element {
  return (
    <Dialog>
      <DialogTrigger>{OPEN_LABEL}</DialogTrigger>
      <DialogContent>
        <DialogTitle>{TEST_DIALOG_LABEL}</DialogTitle>
        <DialogDescription>{DIALOG_VERIFICATION_CONTENT}</DialogDescription>
      </DialogContent>
    </Dialog>
  );
}

export function renderDialogOpenCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  return (
    <Dialog defaultOpen>
      <DialogContent showCloseButton={parameters.get("showCloseButton") !== "false"}>
        <DialogTitle>{TEST_DIALOG_LABEL}</DialogTitle>
        <DialogDescription>{DIALOG_VERIFICATION_CONTENT}</DialogDescription>
      </DialogContent>
    </Dialog>
  );
}

export function renderHuesCase(): JSX.Element {
  return <output data-testid="hues">{HUES.join(", ")}</output>;
}

export function renderHuePickerCase(state: Readonly<HarnessState>): JSX.Element {
  const { event, setEvent, hue, setHue } = state;
  return (
    <>
      <HuePicker
        value={hue}
        onChange={(next) => {
          setHue(next);
          setEvent(next);
        }}
      />
      <EventProbe value={event} />
    </>
  );
}

export function renderInfoTipCase(): JSX.Element {
  return <InfoTip title="Volume" text="Adjust the volume" />;
}

export function renderInputCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters, typedValues, setTypedValues } = state;
  if (parameters.get("label") !== null) {
    return (
      <div>
        <Label htmlFor="email-input">{EMAIL_LABEL}</Label>
        <Input id="email-input" />
      </div>
    );
  }
  if (parameters.get("changes") === "true") {
    return (
      <>
        <Input
          aria-label="Typed input"
          onChange={(change) => {
            const { value } = change.currentTarget;
            setTypedValues((previous: readonly string[]) => [...previous, value]);
          }}
        />
        <output data-testid="event-probe">{typedValues.join(",")}</output>
      </>
    );
  }
  return (
    <Input
      aria-label={parameters.get("ariaLabel") ?? undefined}
      aria-invalid={parameters.get("invalid") === "true" ? true : undefined}
      disabled={parameters.get("disabled") === "true"}
    />
  );
}

export function renderLabelCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  if (parameters.get("input") !== null) {
    return (
      <div>
        <Label htmlFor="email-input">{EMAIL_LABEL}</Label>
        <Input id="email-input" />
      </div>
    );
  }
  return <Label>{EMAIL_LABEL}</Label>;
}

export function renderProgressRingCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  return <ProgressRing progress={Number(parameters.get("progress") ?? "0")} />;
}

export function renderSheetCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters, event, setEvent, sheetVisible, setSheetVisible } = state;
  return sheetVisible ? (
    <>
      <Sheet
        title={parameters.get("title") ?? "Settings"}
        onClose={() => {
          setEvent("close");
          setSheetVisible(false);
        }}
      >
        {SHEET_CONTENT}
      </Sheet>
      <EventProbe value={event} />
    </>
  ) : (
    <EventProbe value={event} />
  );
}

export function renderSideNavCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters, event, setEvent } = state;
  return (
    <>
      <SideNav
        brand={{ name: "OrganicLever", icon: "leaf", hue: "teal" }}
        tabs={tabs}
        current={parameters.get("current")?.toLowerCase() ?? "home"}
        onChange={setEvent}
      />
      <EventProbe value={event} />
    </>
  );
}

export function renderStatCardCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  return (
    <StatCard
      label="Steps"
      value="12500"
      unit="steps"
      hue="teal"
      icon="trend"
      info={parameters.get("info") ?? undefined}
    />
  );
}

export function renderTabBarCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters, event, setEvent } = state;
  return (
    <>
      <TabBar tabs={tabs} current={parameters.get("current")?.toLowerCase() ?? "home"} onChange={setEvent} />
      <EventProbe value={event} />
    </>
  );
}

export function renderTextareaCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters, textareaValue, setTextareaValue } = state;
  return (
    <Textarea
      aria-label="BDD textarea"
      placeholder={parameters.get("placeholder") ?? undefined}
      disabled={parameters.get("disabled") === "true"}
      value={textareaValue}
      onChange={(change) => {
        setTextareaValue(change.currentTarget.value);
      }}
    />
  );
}

export function renderToggleCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters, event, setEvent, toggleValue, setToggleValue } = state;
  return (
    <>
      <Toggle
        value={toggleValue}
        label={parameters.get("label") ?? undefined}
        disabled={parameters.get("disabled") === "true"}
        onChange={(next) => {
          setToggleValue(next);
          setEvent(String(next));
        }}
      />
      <EventProbe value={event} />
    </>
  );
}

export function renderDropdownMenuCase(): JSX.Element {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger data-testid="menu-trigger">{ACCOUNT_LABEL}</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>{PROFILE_LABEL}</DropdownMenuItem>
        <DropdownMenuItem>{BILLING_LABEL}</DropdownMenuItem>
        <DropdownMenuItem>{LOG_OUT_LABEL}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function renderDropdownOptionsCase(): JSX.Element {
  return <DropdownOptions />;
}

export function renderTabsCase(): JSX.Element {
  return (
    <Tabs defaultValue="overview">
      <TabsList>
        <TabsTrigger value="overview">{OVERVIEW_LABEL}</TabsTrigger>
        <TabsTrigger value="details">{DETAILS_LABEL}</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">{OVERVIEW_PANEL_TEXT}</TabsContent>
      <TabsContent value="details">{DETAILS_PANEL_TEXT}</TabsContent>
    </Tabs>
  );
}

export function renderScrollAreaCase(): JSX.Element {
  return (
    <div className="h-[100px] w-64 [&>[data-slot=scroll-area]]:h-full">
      <ScrollArea>
        <div style={{ height: "400px" }}>{LONG_SCROLL_CONTENT}</div>
      </ScrollArea>
    </div>
  );
}

export function renderSeparatorCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  const orientation = parameters.get("orientation") === "vertical" ? "vertical" : "horizontal";
  return (
    <div style={{ height: "40px", width: "120px" }}>
      <Separator orientation={orientation} decorative={parameters.get("decorative") !== "false"} />
    </div>
  );
}

export function renderHighlightCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  return (
    <p>
      <HighlightText text={parameters.get("text") ?? ""} searchTerm={parameters.get("term") ?? ""} />
    </p>
  );
}

export function renderScrollToTopCase(state: Readonly<HarnessState>): JSX.Element {
  const { parameters } = state;
  const thresholdValue = parameters.get("threshold");
  const threshold = thresholdValue === null ? undefined : Number(thresholdValue);
  if (thresholdValue !== null && (!/^\d+$/u.test(thresholdValue) || !Number.isSafeInteger(threshold))) {
    throw new TypeError("Scroll threshold must be a non-negative safe integer");
  }
  return (
    <>
      <div style={{ height: "3000px" }}>{LONG_PAGE_TEXT}</div>
      <ScrollToTop threshold={threshold} />
    </>
  );
}

export function renderSearchCase(): JSX.Element {
  return <SearchHarness />;
}

export function renderThemeToggleCase(): JSX.Element {
  return <ThemeToggle />;
}
