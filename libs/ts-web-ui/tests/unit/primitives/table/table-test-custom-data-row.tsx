import type { JSX } from "react/jsx-runtime";
import { TableCell, TableRow } from "#ui/primitives/table";

const SHORT_CELL_VALUE = "D";

// A custom data row, kept apart from its body so each component nests at most two JSX levels.
export function TableTestCustomDataRow(): JSX.Element {
  return (
    <TableRow>
      <TableCell className="custom-cell">{SHORT_CELL_VALUE}</TableCell>
    </TableRow>
  );
}
