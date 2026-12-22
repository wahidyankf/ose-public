import type { JSX } from "react";
import { TableRow, TableCell } from "./table";

const EMPTY_FILTER_MESSAGE = "No cities match the selected filters.";

export function TableStoryEmptyRow(): JSX.Element {
  return (
    <TableRow>
      <TableCell colSpan={2} className="text-center text-muted-foreground">
        {EMPTY_FILTER_MESSAGE}
      </TableCell>
    </TableRow>
  );
}
