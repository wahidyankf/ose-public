import type { Meta, StoryObj } from "@storybook/react-vite";

import { Table, TableHeader, TableBody, TableCaption } from "./table";
import { TableStoryEmptyRow } from "./table-story-empty-row";
import { TableStoryHeadingRow2 } from "./table-story-heading-row2";
import { TableStoryTokyoRow } from "./table-story-tokyo-row";
import { TableStorySingaporeRow } from "./table-story-singapore-row";
import { TableStoryHeadingRow } from "./table-story-heading-row";

const TABLE_CAPTION = "Software-engineering roles (IC + management)";

const meta: Meta<typeof Table> = {
  title: "Primitives/Table",
  component: Table,
  tags: ["autodocs"],
};

export default meta;

type Story = StoryObj<typeof Table>;

export const Default: Story = {
  render: () => {
    const headingRow = <TableStoryHeadingRow />;
    const singaporeRow = <TableStorySingaporeRow />;
    const tokyoRow = <TableStoryTokyoRow />;
    const headingSection = <TableHeader>{headingRow}</TableHeader>;
    const dataSection = (
      <TableBody>
        {singaporeRow}
        {tokyoRow}
      </TableBody>
    );
    return (
      <Table>
        <TableCaption>{TABLE_CAPTION}</TableCaption>
        {headingSection}
        {dataSection}
      </Table>
    );
  },
};

export const Empty: Story = {
  render: () => {
    const headingRow = <TableStoryHeadingRow2 />;
    const emptyRow = <TableStoryEmptyRow />;
    const headingSection = <TableHeader>{headingRow}</TableHeader>;
    const dataSection = <TableBody>{emptyRow}</TableBody>;
    return (
      <Table>
        {headingSection}
        {dataSection}
      </Table>
    );
  },
};
