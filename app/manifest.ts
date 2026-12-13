import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EdgeCheck", short_name: "EdgeCheck", id: "/",
    description: "Backtest and paper-trade trading strategies on stocks, gold, silver, crypto and forex.",
    start_url: "/", scope: "/", display: "standalone", background_color: "#f6f5f1", theme_color: "#0e1726",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
