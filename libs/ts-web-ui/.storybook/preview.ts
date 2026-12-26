import type { Preview } from "@storybook/react-vite";
import { withThemeByClassName } from "@storybook/addon-themes";

await import("@open-sharia-enterprise/ts-web-ui-token/src/tokens.css");
await import("@open-sharia-enterprise/ts-web-ui-token/src/organiclever.css");
await import("@open-sharia-enterprise/ts-web-ui-token/src/ose.css");
await import("@open-sharia-enterprise/ts-web-ui-token/src/ayokoding.css");
await import("./storybook.css");

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(?<cap17>background|color)$/iu,
        date: /Date$/iu,
      },
    },
    viewport: {
      viewports: {
        mobile: { name: "Mobile", styles: { width: "375px", height: "667px" } },
        tablet: { name: "Tablet", styles: { width: "768px", height: "1024px" } },
        desktop: { name: "Desktop", styles: { width: "1280px", height: "800px" } },
      },
    },
  },
  decorators: [
    withThemeByClassName({
      themes: {
        light: "",
        dark: "dark",
        OSE: "ose",
        AyoKoding: "ayokoding",
        OrganicLever: "organiclever",
      },
      defaultTheme: "light",
      parentSelector: "html",
    }),
  ],
};

const parameters: Preview["parameters"] = preview.parameters;
const decorators: Preview["decorators"] = preview.decorators;
export { parameters, decorators };
