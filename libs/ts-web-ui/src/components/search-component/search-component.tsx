import React from "react";
import { Search, X } from "lucide-react";

interface SearchComponentProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  updateURL: (term: string) => void;
  placeholder: string;
  className?: string;
  inputClassName?: string;
  clearButtonClassName?: string;
}

function renderSearchAdornment(): React.ReactElement {
  return (
    <span className="absolute top-1/2 left-3 -translate-y-1/2 transform text-green-400">
      <Search />
    </span>
  );
}

export function SearchComponent({
  searchTerm,
  setSearchTerm,
  updateURL,
  placeholder,
  className = "relative mb-8",
  inputClassName = "w-full border border-green-400 bg-gray-800 px-4 py-2 pr-12 pl-10 text-green-400 focus:ring-2 focus:ring-green-400 focus:outline-none",
  clearButtonClassName = "absolute top-1/2 right-3 -translate-y-1/2 transform bg-yellow-400 p-1 text-gray-900 transition-colors duration-200 hover:bg-yellow-300",
}: Readonly<SearchComponentProps>): React.ReactElement {
  const handleSearchChange = ({ target }: { readonly target: { readonly value: string } }): void => {
    const newTerm = target.value;
    setSearchTerm(newTerm);
    updateURL(newTerm);
  };

  const clearSearch = (): void => {
    setSearchTerm("");
    updateURL("");
  };

  return (
    <div className={className}>
      <input
        type="text"
        placeholder={placeholder}
        value={searchTerm}
        onChange={handleSearchChange}
        className={inputClassName}
      />
      {renderSearchAdornment()}
      {searchTerm !== "" && (
        <button
          type="submit"
          onClick={clearSearch}
          className={`${clearButtonClassName} [&>svg]:h-4 [&>svg]:w-4`}
          aria-label="Clear search"
        >
          <X />
        </button>
      )}
    </div>
  );
}
