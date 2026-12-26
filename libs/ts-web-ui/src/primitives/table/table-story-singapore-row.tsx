import type { JSX } from "react";
import { TableRow, TableCell } from "./table";

const SINGAPORE_LABEL = "Singapore";
const SINGAPORE_SAVINGS = "$4,200";

export function TableStorySingaporeRow(): JSX.Element {
  return (
    <TableRow>
      <TableCell>{SINGAPORE_LABEL}</TableCell>
      <TableCell>{SINGAPORE_LABEL}</TableCell>
      <TableCell className="text-right">{SINGAPORE_SAVINGS}</TableCell>
    </TableRow>
  );
}
