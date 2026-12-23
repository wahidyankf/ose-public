import type { StorybookConfig } from "@storybook/react-vite";
import tailwindcss from "@tailwindcss/vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-themes", "@storybook/addon-docs"],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  viteFinal: async (viteConfig) => {
    viteConfig.plugins ??= [];
    viteConfig.plugins.push(tailwindcss());
    return viteConfig;
  },
};

const stories: StorybookConfig["stories"] = config.stories;
const addons: StorybookConfig["addons"] = config.addons;
const framework: StorybookConfig["framework"] = config.framework;
const viteFinal: StorybookConfig["viteFinal"] = config.viteFinal;
export { stories, addons, framework, viteFinal };
