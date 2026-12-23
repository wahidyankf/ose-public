import type { JSX } from "react";
import { TableHead, TableHeader, TableRow } from "#ui/primitives/table";

export function InvoiceTableHeader({ heading }: Readonly<{ heading: string }>): JSX.Element {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>{heading}</TableHead>
      </TableRow>
    </TableHeader>
  );
}
