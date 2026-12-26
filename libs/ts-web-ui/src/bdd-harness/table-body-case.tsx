import type { JSX } from "react/jsx-runtime";
import { TableBody, TableCell, TableRow } from "#ui/index";

export function TableBodyCase({ cell }: Readonly<{ cell: string }>): JSX.Element {
  return (
    <TableBody>
      <TableRow>
        <TableCell>{cell}</TableCell>
      </TableRow>
    </TableBody>
  );
}
