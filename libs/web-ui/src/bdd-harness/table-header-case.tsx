import type { JSX } from "react/jsx-runtime";
import { TableHead, TableHeader, TableRow } from "#ui/index";

export function TableHeaderCase({ header }: Readonly<{ header: string }>): JSX.Element {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>{header}</TableHead>
      </TableRow>
    </TableHeader>
  );
}
