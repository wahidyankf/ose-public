import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { render } from "@testing-library/react";
import { expect } from "vitest";

import {
  Alert,
  AlertTitle,
  AlertDescription,
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Dialog,
  DialogContent,
  Input,
  Label,
} from "#ui/index";

import { VisualDialogHeader } from "./visual-dialog-header";
import type { FeatureView, StepView } from "#ui-test/scenario-views";

const ALERT_TITLE = "Title";
const ALERT_DESCRIPTION = "Description";
const BUTTON_LABEL = "Button";
const CARD_TITLE = "Card title";
const CARD_CONTENT = "Card content";
const DIALOG_TITLE = "Dialog title";
const DIALOG_DESCRIPTION = "Dialog description";
const FIELD_LABEL = "Name";

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../specs/libs/ts-web-ui/behaviours/visual/components-visual.feature`,
);

// Unit proof of the base-state markup. Pixel baselines are proven in a browser by the e2e
// screenshot comparison; jsdom has no layout or painting, so this level checks the markup only.
describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/visual/components-visual.feature: Alert, Button, Card, Dialog, Input, and Label match their visual baselines
  Scenario("Alert, Button, Card, Dialog, Input, and Label match their visual baselines", ({ When, Then }: StepView) => {
    let markup: string[] = [];

    When("the Alert, Button, Card, Dialog, Input, and Label are each rendered in their base state", () => {
      markup = [
        render(
          <Alert>
            <AlertTitle>{ALERT_TITLE}</AlertTitle>
            <AlertDescription>{ALERT_DESCRIPTION}</AlertDescription>
          </Alert>,
        ).container.innerHTML,
        render(<Button>{BUTTON_LABEL}</Button>).container.innerHTML,
        render(
          <Card>
            <CardHeader>
              <CardTitle>{CARD_TITLE}</CardTitle>
            </CardHeader>
            <CardContent>{CARD_CONTENT}</CardContent>
          </Card>,
        ).container.innerHTML,
        render(
          <Dialog open>
            <DialogContent>
              <VisualDialogHeader title={DIALOG_TITLE} description={DIALOG_DESCRIPTION} />
            </DialogContent>
          </Dialog>,
        ).baseElement.innerHTML,
        render(<Input placeholder="Name" />).container.innerHTML,
        render(<Label>{FIELD_LABEL}</Label>).container.innerHTML,
      ];
    });

    Then("the six base component screenshots match their committed visual baselines", () => {
      expect(markup.every((html) => html.length > 0)).toBe(true);
      expect(markup.join("\n")).toMatchSnapshot("base component markup");
    });
  });
});
