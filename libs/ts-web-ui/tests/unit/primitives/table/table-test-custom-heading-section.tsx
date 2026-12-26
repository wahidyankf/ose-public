import type { JSX } from "react/jsx-runtime";
import { TableHeader } from "#ui/primitives/table";
import { TableTestCustomHeadingRow } from "./table-test-custom-heading-row";

export function TableTestCustomHeadingSection(): JSX.Element {
  return (
    <TableHeader className="custom-header">
      <TableTestCustomHeadingRow />
    </TableHeader>
  );
}
