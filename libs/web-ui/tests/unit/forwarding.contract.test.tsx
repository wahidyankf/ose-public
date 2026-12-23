import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it, vi } from "vitest";
import { Button as ComponentButton } from "#ui/components/button";
import { Card as ComponentCard } from "#ui/components/card";
import { Dialog as ComponentDialog, DialogTrigger as ComponentDialogTrigger } from "#ui/components/dialog";
import { Button as PrimitiveButton } from "#ui/primitives/button";
import { Card as PrimitiveCard } from "#ui/primitives/card";
import { Dialog as PrimitiveDialog, DialogTrigger as PrimitiveDialogTrigger } from "#ui/primitives/dialog";
import { Table } from "#ui/primitives/table";

const FORWARD_LABEL = "Forwarded control";
const FORWARD_VALUE = "forwarded-native-value";
const FORWARD_TEST_ID = "forwarded-native-target";

it("forwards native button attributes, ref, and click through the component wrapper", () => {
  const ref = createRef<HTMLButtonElement>();
  const onClick = vi.fn<() => void>();
  render(
    <ComponentButton ref={ref} data-contract={FORWARD_VALUE} aria-label={FORWARD_LABEL} onClick={onClick}>
      {FORWARD_LABEL}
    </ComponentButton>,
  );
  const button = screen.getByRole("button", { name: FORWARD_LABEL });
  expect(button.dataset.contract).toBe(FORWARD_VALUE);
  expect(ref.current).toBe(button);
  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
});

it("forwards native button attributes, ref, and click through the primitive wrapper", () => {
  const ref = createRef<HTMLButtonElement>();
  const onClick = vi.fn<() => void>();
  render(
    <PrimitiveButton ref={ref} data-contract={FORWARD_VALUE} aria-label={FORWARD_LABEL} onClick={onClick}>
      {FORWARD_LABEL}
    </PrimitiveButton>,
  );
  const button = screen.getByRole("button", { name: FORWARD_LABEL });
  expect(button.dataset.contract).toBe(FORWARD_VALUE);
  expect(ref.current).toBe(button);
  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
});

it("forwards native div attributes, ref, and click through the component card", () => {
  const ref = createRef<HTMLDivElement>();
  const onClick = vi.fn<() => void>();
  render(<ComponentCard ref={ref} data-testid={FORWARD_TEST_ID} aria-label={FORWARD_LABEL} onClick={onClick} />);
  const card = screen.getByTestId(FORWARD_TEST_ID);
  expect(card.getAttribute("aria-label")).toBe(FORWARD_LABEL);
  expect(ref.current).toBe(card);
  fireEvent.click(card);
  expect(onClick).toHaveBeenCalledTimes(1);
});

it("forwards native div attributes, ref, and click through the primitive card", () => {
  const ref = createRef<HTMLDivElement>();
  const onClick = vi.fn<() => void>();
  render(<PrimitiveCard ref={ref} data-testid={FORWARD_TEST_ID} aria-label={FORWARD_LABEL} onClick={onClick} />);
  const card = screen.getByTestId(FORWARD_TEST_ID);
  expect(card.getAttribute("aria-label")).toBe(FORWARD_LABEL);
  expect(ref.current).toBe(card);
  fireEvent.click(card);
  expect(onClick).toHaveBeenCalledTimes(1);
});

it("forwards the component dialog trigger props and root open-change callback", () => {
  const ref = createRef<HTMLButtonElement>();
  const onClick = vi.fn<() => void>();
  const onOpenChange = vi.fn<(open: boolean) => void>();
  render(
    <ComponentDialog onOpenChange={onOpenChange}>
      <ComponentDialogTrigger ref={ref} data-contract={FORWARD_VALUE} aria-label={FORWARD_LABEL} onClick={onClick}>
        {FORWARD_LABEL}
      </ComponentDialogTrigger>
    </ComponentDialog>,
  );
  const button = screen.getByRole("button", { name: FORWARD_LABEL });
  expect(button.dataset.contract).toBe(FORWARD_VALUE);
  expect(ref.current).toBe(button);
  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(onOpenChange).toHaveBeenCalledWith(true);
});

it("forwards the primitive dialog trigger props and root open-change callback", () => {
  const ref = createRef<HTMLButtonElement>();
  const onClick = vi.fn<() => void>();
  const onOpenChange = vi.fn<(open: boolean) => void>();
  render(
    <PrimitiveDialog onOpenChange={onOpenChange}>
      <PrimitiveDialogTrigger ref={ref} data-contract={FORWARD_VALUE} aria-label={FORWARD_LABEL} onClick={onClick}>
        {FORWARD_LABEL}
      </PrimitiveDialogTrigger>
    </PrimitiveDialog>,
  );
  const button = screen.getByRole("button", { name: FORWARD_LABEL });
  expect(button.dataset.contract).toBe(FORWARD_VALUE);
  expect(ref.current).toBe(button);
  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(onOpenChange).toHaveBeenCalledWith(true);
});

it("forwards native table attributes, ref, and click to the table rather than its scroll container", () => {
  const ref = createRef<HTMLTableElement>();
  const onClick = vi.fn<() => void>();
  render(<Table ref={ref} data-contract={FORWARD_VALUE} aria-label={FORWARD_LABEL} onClick={onClick} />);
  const table = screen.getByRole("table", { name: FORWARD_LABEL });
  expect(table.dataset.contract).toBe(FORWARD_VALUE);
  expect(ref.current).toBe(table);
  fireEvent.click(table);
  expect(onClick).toHaveBeenCalledTimes(1);
});
