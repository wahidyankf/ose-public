import type { JSX } from "react";
import { TableRow, TableHead } from "./table";

const SAVINGS_COLUMN_LABEL = "Essential savings (USD)";
const COUNTRY_LABEL = "Country";
const CITY_LABEL = "City";

export function TableStoryHeadingRow(): JSX.Element {
  return (
    <TableRow>
      <TableHead>{COUNTRY_LABEL}</TableHead>
      <TableHead>{CITY_LABEL}</TableHead>
      <TableHead className="text-right">{SAVINGS_COLUMN_LABEL}</TableHead>
    </TableRow>
  );
}
