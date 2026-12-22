import type { JSX } from "react";
import { TableRow, TableHead } from "./table";

const COUNTRY_LABEL = "Country";
const CITY_LABEL = "City";

export function TableStoryHeadingRow2(): JSX.Element {
  return (
    <TableRow>
      <TableHead>{COUNTRY_LABEL}</TableHead>
      <TableHead>{CITY_LABEL}</TableHead>
    </TableRow>
  );
}
