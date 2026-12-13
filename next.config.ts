import type { NextConfig } from "next";
const config: NextConfig = {
  trailingSlash: true,
  outputFileTracingIncludes: { "/**": ["./data/private/prices.json"] },
};
export default config;
