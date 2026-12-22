import type { JSX } from "react/jsx-runtime";
import { Table, TableCaption } from "#ui/index";
import { TableBodyCase } from "./table-body-case";
import { TableHeaderCase } from "./table-header-case";

export function TableCase({
  caption,
  header,
  cell,
}: Readonly<{ caption: string; header: string; cell: string }>): JSX.Element {
  return (
    <Table>
      <TableCaption>{caption}</TableCaption>
      <TableHeaderCase header={header} />
      <TableBodyCase cell={cell} />
    </Table>
  );
}
