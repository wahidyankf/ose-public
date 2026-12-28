import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { screen, within } from "@testing-library/react";
import { mountAcrossSteps } from "#ui-test/scenario-support";
import type { FeatureView, StepView } from "#ui-test/scenario-views";
import { expect } from "vitest";
import { Table, TableCaption } from "#ui/primitives/table";

import { InvoiceTableBody } from "./invoice-table-body";
import { InvoiceTableHeader } from "./invoice-table-header";

const INVOICE_TABLE_CAPTION = "Invoices";
const INVOICE_COLUMN_HEADING = "Invoice";
const INVOICE_CELL_VALUE = "INV-001";

const feature = await loadFeature(
  `${import.meta.dirname}/../../../../../../specs/libs/ts-web-ui/behaviours/table/table.feature`,
);

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/table/table.feature: A table exposes header, body, rows, cells, and caption as table semantics
  Scenario(
    "A table exposes header, body, rows, cells, and caption as table semantics",
    ({ Given, Then, And }: StepView) => {
      Given('a table with the caption "Invoices", the column header "Invoice", and the body row cell "INV-001"', () => {
        mountAcrossSteps(
          <Table>
            <TableCaption>{INVOICE_TABLE_CAPTION}</TableCaption>
            <InvoiceTableHeader heading={INVOICE_COLUMN_HEADING} />
            <InvoiceTableBody value={INVOICE_CELL_VALUE} />
          </Table>,
        );
      });

      Then('the table has the caption "Invoices"', () => {
        const table = screen.getByRole("table");

        expect(within(table).getByText("Invoices").tagName).toBe("CAPTION");
      });

      And('the table has the column header "Invoice"', () => {
        expect(screen.getByRole("columnheader", { name: "Invoice" })).toBeTruthy();
      });

      And('the table has a body row with the cell "INV-001"', () => {
        const table = screen.getByRole("table");
        const bodyRows = within(table)
          .getAllByRole("row")
          .filter((row: Readonly<Pick<Element, "closest">>) => row.closest("tbody") !== null);
        expect(bodyRows).toHaveLength(1);
        const bodyRow = within(table).getByRole("row", { name: "INV-001" });
        expect(bodyRows).toContain(bodyRow);
        expect(within(bodyRow).getByRole("cell", { name: "INV-001" })).toBeTruthy();
      });
    },
  );
});
