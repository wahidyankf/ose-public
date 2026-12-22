import type { JSX } from "react";
import { TableBody, TableCell, TableRow } from "#ui/primitives/table";

export function InvoiceTableBody({ value }: Readonly<{ value: string }>): JSX.Element {
  return (
    <TableBody>
      <TableRow>
        <TableCell>{value}</TableCell>
      </TableRow>
    </TableBody>
  );
}
