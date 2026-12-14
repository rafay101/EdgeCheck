import { ImageResponse } from "next/og";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "EdgeCheck: backtest a trading idea, then paper-trade it";
export default function OG() {
  return new ImageResponse(
    (<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "linear-gradient(160deg,#0e1726,#1b2f52)", color: "#eef2f8" }}>
      <div style={{ fontSize: 34, color: "#7fb6f5", display: "flex" }}>EdgeCheck</div>
      <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, display: "flex" }}>Test a trading idea before you put money on it</div>
      <div style={{ fontSize: 32, color: "#9fb0c8", display: "flex" }}>Backtest on 18 years of prices. Paper-trade on live ones. 56 strategies checked.</div>
    </div>), size);
}
