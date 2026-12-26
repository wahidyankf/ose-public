import type { JSX } from "react";
import { CardAction } from "./card";
import { Button } from "#ui/primitives/button";

const EDIT_LABEL = "Edit";

export function CardActionEdit(): JSX.Element {
  return (
    <CardAction>
      <Button size="sm" variant="outline">
        {EDIT_LABEL}
      </Button>
    </CardAction>
  );
}
