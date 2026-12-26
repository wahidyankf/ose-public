import type { JSX } from "react/jsx-runtime";
import { useState } from "react";
import { SearchComponent } from "#ui/index";
import { updateURL } from "./harness-helpers";

export function SearchHarness(): JSX.Element {
  const [term, setTerm] = useState("");
  return <SearchComponent searchTerm={term} setSearchTerm={setTerm} updateURL={updateURL} placeholder="Search posts" />;
}
