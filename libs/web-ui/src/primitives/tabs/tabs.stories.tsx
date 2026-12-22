import type { Meta, StoryObj } from "@storybook/react-vite";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

const OVERVIEW_LABEL = "Overview";
const ANALYTICS_LABEL = "Analytics";
const REPORTS_LABEL = "Reports";
const OVERVIEW_PANEL_TEXT = "Overview panel content.";
const ANALYTICS_PANEL_TEXT = "Analytics panel content.";
const REPORTS_PANEL_TEXT = "Reports panel content.";
const ACCOUNT_LABEL = "Account";
const PASSWORD_LABEL = "Password";
const NOTIFICATIONS_LABEL = "Notifications";
const ACCOUNT_PANEL_TEXT = "Account settings panel.";
const PASSWORD_PANEL_TEXT = "Password settings panel.";
const NOTIFICATIONS_PANEL_TEXT = "Notification settings panel.";
const ACTIVE_LABEL = "Active";
const DISABLED_LABEL = "Disabled";
const OTHER_LABEL = "Other";
const ACTIVE_PANEL_TEXT = "Active tab content.";
const OTHER_PANEL_TEXT = "Other tab content.";

const meta: Meta<typeof Tabs> = {
  title: "Primitives/Tabs",
  component: Tabs,
  tags: ["autodocs"],
  argTypes: {
    orientation: {
      control: "select",
      options: ["horizontal", "vertical"],
    },
  },
  args: {
    orientation: "horizontal",
    defaultValue: "account",
  },
};

export default meta;

type Story = StoryObj<typeof Tabs>;

export const Default: Story = {
  render: ({ orientation, defaultValue }) => (
    <Tabs orientation={orientation} defaultValue={defaultValue} className="w-80">
      <TabsList>
        <TabsTrigger value="account">{ACCOUNT_LABEL}</TabsTrigger>
        <TabsTrigger value="password">{PASSWORD_LABEL}</TabsTrigger>
      </TabsList>
      <TabsContent value="account">
        <p className="text-sm text-muted-foreground">{ACCOUNT_PANEL_TEXT}</p>
      </TabsContent>
      <TabsContent value="password">
        <p className="text-sm text-muted-foreground">{PASSWORD_PANEL_TEXT}</p>
      </TabsContent>
    </Tabs>
  ),
};

export const LineVariant: Story = {
  name: "Line Variant",
  render: () => (
    <Tabs defaultValue="overview" className="w-80">
      <TabsList variant="line">
        <TabsTrigger value="overview">{OVERVIEW_LABEL}</TabsTrigger>
        <TabsTrigger value="analytics">{ANALYTICS_LABEL}</TabsTrigger>
        <TabsTrigger value="reports">{REPORTS_LABEL}</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">
        <p className="text-sm text-muted-foreground">{OVERVIEW_PANEL_TEXT}</p>
      </TabsContent>
      <TabsContent value="analytics">
        <p className="text-sm text-muted-foreground">{ANALYTICS_PANEL_TEXT}</p>
      </TabsContent>
      <TabsContent value="reports">
        <p className="text-sm text-muted-foreground">{REPORTS_PANEL_TEXT}</p>
      </TabsContent>
    </Tabs>
  ),
};

export const Vertical: Story = {
  render: () => (
    <Tabs defaultValue="account" orientation="vertical" className="w-80">
      <TabsList>
        <TabsTrigger value="account">{ACCOUNT_LABEL}</TabsTrigger>
        <TabsTrigger value="password">{PASSWORD_LABEL}</TabsTrigger>
        <TabsTrigger value="notifications">{NOTIFICATIONS_LABEL}</TabsTrigger>
      </TabsList>
      <TabsContent value="account">
        <p className="text-sm text-muted-foreground">{ACCOUNT_PANEL_TEXT}</p>
      </TabsContent>
      <TabsContent value="password">
        <p className="text-sm text-muted-foreground">{PASSWORD_PANEL_TEXT}</p>
      </TabsContent>
      <TabsContent value="notifications">
        <p className="text-sm text-muted-foreground">{NOTIFICATIONS_PANEL_TEXT}</p>
      </TabsContent>
    </Tabs>
  ),
};

export const Disabled: Story = {
  render: () => (
    <Tabs defaultValue="active" className="w-80">
      <TabsList>
        <TabsTrigger value="active">{ACTIVE_LABEL}</TabsTrigger>
        <TabsTrigger value="disabled" disabled>
          {DISABLED_LABEL}
        </TabsTrigger>
        <TabsTrigger value="other">{OTHER_LABEL}</TabsTrigger>
      </TabsList>
      <TabsContent value="active">
        <p className="text-sm text-muted-foreground">{ACTIVE_PANEL_TEXT}</p>
      </TabsContent>
      <TabsContent value="other">
        <p className="text-sm text-muted-foreground">{OTHER_PANEL_TEXT}</p>
      </TabsContent>
    </Tabs>
  ),
};
