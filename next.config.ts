import type { NextConfig } from "next";
const config: NextConfig = {
  trailingSlash: true,
  outputFileTracingIncludes: { "/api/backtest": ["./data/private/prices.json"] },
};
export default config;
