import type { JSX } from "react/jsx-runtime";
import { TableBody } from "#ui/primitives/table";
import { TableTestCustomDataRow } from "./table-test-custom-data-row";

export function TableTestCustomBodySection(): JSX.Element {
  return (
    <TableBody className="custom-body">
      <TableTestCustomDataRow />
    </TableBody>
  );
}
