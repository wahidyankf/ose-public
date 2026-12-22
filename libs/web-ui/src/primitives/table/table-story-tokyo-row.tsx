import type { JSX } from "react";
import { TableRow, TableCell } from "./table";

const JAPAN_LABEL = "Japan";
const TOKYO_LABEL = "Tokyo";
const TOKYO_SAVINGS = "$3,100";

export function TableStoryTokyoRow(): JSX.Element {
  return (
    <TableRow>
      <TableCell>{JAPAN_LABEL}</TableCell>
      <TableCell>{TOKYO_LABEL}</TableCell>
      <TableCell className="text-right">{TOKYO_SAVINGS}</TableCell>
    </TableRow>
  );
}
