import type { JSX } from "react/jsx-runtime";
import { useState } from "react";
import { SearchComponent } from "./search-component";

export function SearchPrefilledTerm(): JSX.Element {
  const [searchTerm, setSearchTerm] = useState("react");
  return (
    <div className="w-80">
      <SearchComponent
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        updateURL={() => {
          /* The isolated story has no application URL to update. */
        }}
        placeholder="Search topics..."
      />
    </div>
  );
}
