import { render, screen, within } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Table, TableCaption } from "#ui/primitives/table";

import { InvoiceTableBody } from "./invoice-table-body";
import { InvoiceTableHeader } from "./invoice-table-header";

const INVOICE_TABLE_CAPTION = "Invoices";
const INVOICE_COLUMN_HEADING = "Invoice";
const INVOICE_CELL_VALUE = "INV-001";

describe("Table scenarios", () => {
  // @scenario specs/libs/ts-web-ui/behaviours/table/table.feature: A table exposes header, body, rows, cells, and caption as table semantics
  it("exposes header, body, rows, cells, and caption as table semantics", () => {
    render(
      <Table>
        <TableCaption>{INVOICE_TABLE_CAPTION}</TableCaption>
        <InvoiceTableHeader heading={INVOICE_COLUMN_HEADING} />
        <InvoiceTableBody value={INVOICE_CELL_VALUE} />
      </Table>,
    );
    const table = screen.getByRole("table");

    expect(within(table).getByText("Invoices").tagName).toBe("CAPTION");
    expect(screen.getByRole("columnheader", { name: "Invoice" })).toBeTruthy();
    const bodyRows = within(table)
      .getAllByRole("row")
      .filter((row: Readonly<Pick<Element, "closest">>) => row.closest("tbody") !== null);
    expect(bodyRows).toHaveLength(1);
    const bodyRow = within(table).getByRole("row", { name: "INV-001" });
    expect(bodyRows).toContain(bodyRow);
    expect(within(bodyRow).getByRole("cell", { name: "INV-001" })).toBeTruthy();
  });
});
