import type { NextConfig } from "next";
const config: NextConfig = {
  trailingSlash: true,
  async redirects() { return [{ source: "/test", destination: "/backtest/", permanent: true }, { source: "/test/", destination: "/backtest/", permanent: true }]; },
  outputFileTracingIncludes: { "/**": ["./data/private/prices.json"] },
};
export default config;
