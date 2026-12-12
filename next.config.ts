import type { NextConfig } from "next";

const config: NextConfig = {
  images: { unoptimized: true }, // no image optimisation service
  transpilePackages: ["@vaaro/i18n"],
};
export default config;
