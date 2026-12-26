import type { JSX } from "react";

const TERMS_FIRST_PARAGRAPH =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";
const TERMS_SECOND_PARAGRAPH =
  "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.";
const TERMS_THIRD_PARAGRAPH =
  "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.";
const TERMS_FOURTH_PARAGRAPH =
  "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.";
const TERMS_FIFTH_PARAGRAPH =
  "Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam.";

export function DialogStoryTermsText(): JSX.Element {
  return (
    <div className="max-h-60 space-y-2 overflow-y-auto text-sm text-muted-foreground">
      <p>{TERMS_FIRST_PARAGRAPH}</p>
      <p>{TERMS_SECOND_PARAGRAPH}</p>
      <p>{TERMS_THIRD_PARAGRAPH}</p>
      <p>{TERMS_FOURTH_PARAGRAPH}</p>
      <p>{TERMS_FIFTH_PARAGRAPH}</p>
    </div>
  );
}
