import type { NextConfig } from "next";

/**
 * This version is plain files: no server code, no database and no forms. The security headers are in vercel.json,
 * because the host sends them.
 */
const config: NextConfig = {
  output: "export",
  poweredByHeader: false,
  reactStrictMode: true,
  turbopack: { root: import.meta.dirname },
};

export default config;
