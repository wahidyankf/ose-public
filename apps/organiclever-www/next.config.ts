import "./src/env-loader.ts";
import "./src/env.ts";
import type { NextConfig } from "next";
import { env as buildEnvironment } from "node:process";

const standaloneRoot = buildEnvironment.ORGANICLEVER_WWW_STANDALONE_ROOT;

const nextConfig: NextConfig = {
  ...(standaloneRoot === undefined ? {} : { output: "standalone", outputFileTracingRoot: standaloneRoot }),
  transpilePackages: [
    "@open-sharia-enterprise/ts-web-ui",
    "@open-sharia-enterprise/ts-web-ui-token",
    "@t3-oss/env-nextjs",
    "@t3-oss/env-core",
  ],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
