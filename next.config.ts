import type { NextConfig } from "next";
const config: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  serverExternalPackages: ["esbuild"],
  turbopack: { root: process.cwd() },
  output: "export",
  trailingSlash: true,
  poweredByHeader: false,
  devIndicators: false,
};
export default config;
