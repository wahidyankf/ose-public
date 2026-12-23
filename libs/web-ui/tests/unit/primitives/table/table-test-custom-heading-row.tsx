import type { JSX } from "react/jsx-runtime";
import { TableRow, TableHead } from "#ui/primitives/table";

const SHORT_COLUMN_HEADING = "H";

export function TableTestCustomHeadingRow(): JSX.Element {
  return (
    <TableRow className="custom-row">
      <TableHead className="custom-head">{SHORT_COLUMN_HEADING}</TableHead>
    </TableRow>
  );
}
