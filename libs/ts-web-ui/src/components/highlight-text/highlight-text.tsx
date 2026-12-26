import React from "react";
import { highlightText } from "./highlight-text-parts";

interface HighlightTextProps {
  text: string;
  searchTerm: string;
  highlightClassName?: string;
}

export function HighlightText({ text, searchTerm, highlightClassName }: Readonly<HighlightTextProps>): React.ReactNode {
  return <>{highlightText(text, searchTerm, highlightClassName)}</>;
}
