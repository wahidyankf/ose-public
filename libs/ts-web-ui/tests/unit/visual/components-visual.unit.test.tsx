import { render } from "@testing-library/react";
import { describe, it, expect } from "vitest";

import { Alert, AlertTitle, AlertDescription } from "#ui/components/alert";
import { Button } from "#ui/components/button";
import { Card, CardHeader, CardTitle, CardContent } from "#ui/components/card";
import { Dialog, DialogContent } from "#ui/components/dialog";
import { Input } from "#ui/components/input";
import { Label } from "#ui/components/label";

import { VisualDialogHeader } from "./visual-dialog-header";

const ALERT_TITLE = "Title";
const ALERT_DESCRIPTION = "Description";
const BUTTON_LABEL = "Button";
const CARD_TITLE = "Card title";
const CARD_CONTENT = "Card content";
const DIALOG_TITLE = "Dialog title";
const DIALOG_DESCRIPTION = "Dialog description";
const FIELD_LABEL = "Name";

// Unit proof of the base-state markup. Pixel baselines are proven in a browser by the e2e
// screenshot comparison; jsdom has no layout or painting, so this level checks the markup only.
describe("base component markup baselines", () => {
  // @scenario specs/libs/ts-web-ui/behaviours/visual/components-visual.feature: Alert, Button, Card, Dialog, Input, and Label match their visual baselines
  it("renders the six base components in their base state", () => {
    const markup = [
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

    expect(markup.every((html) => html.length > 0)).toBe(true);
    expect(markup.join("\n")).toMatchSnapshot("base component markup");
  });
});
