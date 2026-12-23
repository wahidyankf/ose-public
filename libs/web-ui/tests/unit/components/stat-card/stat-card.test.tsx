import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { StatCard } from "#ui/components/stat-card";

describe("StatCard", () => {
  const defaultProps = {
    label: "Steps",
    value: "12500",
    unit: "steps",
    hue: "teal" as const,
    icon: "trend",
  };

  it("renders label", () => {
    render(
      <StatCard
        label={defaultProps.label}
        value={defaultProps.value}
        unit={defaultProps.unit}
        hue={defaultProps.hue}
        icon={defaultProps.icon}
      />,
    );
    expect(screen.getByText("Steps")).toBeTruthy();
  });

  it("renders value", () => {
    render(
      <StatCard
        label={defaultProps.label}
        value={defaultProps.value}
        unit={defaultProps.unit}
        hue={defaultProps.hue}
        icon={defaultProps.icon}
      />,
    );
    expect(screen.getByText("12500")).toBeTruthy();
  });

  it("renders unit", () => {
    render(
      <StatCard
        label={defaultProps.label}
        value={defaultProps.value}
        unit={defaultProps.unit}
        hue={defaultProps.hue}
        icon={defaultProps.icon}
      />,
    );
    expect(screen.getByText("steps")).toBeTruthy();
  });

  it("renders InfoTip when info provided", () => {
    render(
      <StatCard
        label={defaultProps.label}
        value={defaultProps.value}
        unit={defaultProps.unit}
        hue={defaultProps.hue}
        icon={defaultProps.icon}
        info="Daily steps"
      />,
    );
    expect(screen.getByRole("button", { name: "Steps" })).toBeTruthy();
  });

  it("no InfoTip when info absent", () => {
    render(
      <StatCard
        label={defaultProps.label}
        value={defaultProps.value}
        unit={defaultProps.unit}
        hue={defaultProps.hue}
        icon={defaultProps.icon}
      />,
    );
    expect(screen.queryByRole("button", { name: "Steps" })).toBeNull();
  });
});
