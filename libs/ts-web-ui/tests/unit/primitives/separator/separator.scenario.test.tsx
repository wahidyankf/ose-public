import { render } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Separator } from "#ui/primitives/separator";

describe("Separator scenarios", () => {
  // @scenario specs/libs/ts-web-ui/behaviours/separator/separator.feature: A separator renders horizontal or vertical and decorative by default
  const scenarios: ["horizontal" | "vertical", boolean, string][] = [
    ["horizontal", true, "none"],
    ["vertical", true, "none"],
    ["horizontal", false, "separator"],
  ];
  it.each(scenarios)("renders orientation %s with decorative %s as role %s", (orientation, decorative, role) => {
    const { container } = render(<Separator orientation={orientation} decorative={decorative} />);
    const separator = container.querySelector<HTMLElement>('[data-slot="separator"]');

    expect(separator?.dataset.orientation).toBe(orientation);
    expect(separator?.getAttribute("role")).toBe(role);
  });
});
