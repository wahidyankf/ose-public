import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { HighlightText } from "#ui/components/highlight-text";
import { highlightText } from "#ui/components/highlight-text/highlight-text-parts";

const EXPECTED_HIGHLIGHT_COUNT = 3;

describe("HighlightText", () => {
  it("renders text without highlighting when no search term is provided", () => {
    render(<HighlightText text="Hello, world!" searchTerm="" />);
    expect(screen.getByText("Hello, world!")).toBeDefined();
    expect(screen.queryByRole("mark")).toBeNull();
  });

  it("highlights matching text when search term is provided", () => {
    render(<HighlightText text="Hello, world!" searchTerm="world" />);
    const highlightedText = screen.getByText(
      (content, element: Readonly<Pick<Element, "tagName">> | null) =>
        element?.tagName.toLowerCase() === "mark" && content === "world",
    );
    expect(highlightedText).toBeDefined();
    expect([...highlightedText.classList]).toContain("bg-yellow-300");
    expect([...highlightedText.classList]).toContain("text-gray-900");
  });

  it("is case-insensitive when highlighting", () => {
    render(<HighlightText text="Hello, World!" searchTerm="world" />);
    const highlightedText = screen.getByText(
      (content, element: Readonly<Pick<Element, "tagName">> | null) =>
        element?.tagName.toLowerCase() === "mark" && content === "World",
    );
    expect(highlightedText).toBeDefined();
  });

  it("handles multiple occurrences of search term", () => {
    render(<HighlightText text="Hello, hello, hello!" searchTerm="hello" />);
    const highlightedTexts = screen.getAllByText(
      (content, element: Readonly<Pick<Element, "tagName">> | null) =>
        element?.tagName.toLowerCase() === "mark" && content.toLowerCase() === "hello",
    );
    expect(highlightedTexts).toHaveLength(EXPECTED_HIGHLIGHT_COUNT);
  });

  it("marks each case-insensitive occurrence of a literal search term such as C++", () => {
    const { container } = render(<HighlightText text="C++, Compact C, and c++" searchTerm="C++" />);

    expect(
      Array.from(container.querySelectorAll("mark"), (mark: Readonly<Pick<Node, "textContent">>) => mark.textContent),
    ).toEqual(["C++", "c++"]);
    expect(container.textContent).toBe("C++, Compact C, and c++");
  });

  it("accepts custom highlightClassName override", () => {
    render(<HighlightText text="Hello, world!" searchTerm="world" highlightClassName="custom-class" />);
    const highlightedText = screen.getByText(
      (content, element: Readonly<Pick<Element, "tagName">> | null) =>
        element?.tagName.toLowerCase() === "mark" && content === "world",
    );
    expect([...highlightedText.classList]).toContain("custom-class");
  });
});

describe("highlightText", () => {
  it("returns original text when no search term is provided", () => {
    const result = highlightText("Hello, world!", "");
    expect(result).toBe("Hello, world!");
  });

  it("returns React elements with highlighted parts", () => {
    const result = highlightText("Hello, world!", "world");

    expect(Array.isArray(result)).toBe(true);

    if (typeof result !== "string") {
      const [, highlightedPart] = result;

      expect(React.isValidElement(highlightedPart)).toBe(true);
      if (React.isValidElement(highlightedPart)) {
        expect(highlightedPart.type).toBe("mark");
        expect(highlightedPart.props).toHaveProperty("children", "world");
      }
    }
  });

  it("uses custom highlightClassName when provided", () => {
    const result = highlightText("Hello, world!", "world", "custom-class");

    expect(Array.isArray(result)).toBe(true);

    if (typeof result !== "string") {
      const [, highlightedPart] = result;
      expect(React.isValidElement(highlightedPart)).toBe(true);
      if (React.isValidElement(highlightedPart)) {
        expect(highlightedPart.props).toHaveProperty("className", "custom-class");
      }
    }
  });
});
