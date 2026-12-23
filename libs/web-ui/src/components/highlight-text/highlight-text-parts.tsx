import React from "react";

export function highlightText(
  text: string,
  searchTerm: string,
  highlightClassName = "bg-yellow-300 text-gray-900",
): string | React.ReactNode[] {
  if (searchTerm === "") {
    return text;
  }

  const literalTerm = searchTerm.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
  const matches = text.matchAll(new RegExp(literalTerm, "giu"));
  const parts: React.ReactNode[] = [];
  let end = 0;

  for (const match of matches) {
    const { index: start } = match;
    const [matchedText] = match;
    parts.push(
      text.slice(end, start),
      <mark key={start} className={highlightClassName}>
        {matchedText}
      </mark>,
    );
    end = start + matchedText.length;
  }

  parts.push(text.slice(end));
  return parts;
}
