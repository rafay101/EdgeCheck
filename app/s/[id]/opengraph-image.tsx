import { ImageResponse } from "next/og";
import { all, byId, spy, isKept } from "@/lib/data";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export function generateStaticParams() { return all.map((s) => ({ id: s.id })); }
export default async function OG({ params }: { params: Promise<{ id: string }> }) {
  const s = byId((await params).id)!;
  const p = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;
  const kept = isKept(s.id);
  const stat = (k: string, v: string, b: string) => (
    <div style={{ display: "flex", flexDirection: "column", background: "rgba(255,255,255,.06)", borderRadius: 18, padding: "22px 28px", width: 330 }}>
      <div style={{ fontSize: 24, color: "#9fb0c8", display: "flex" }}>{k}</div>
      <div style={{ fontSize: 58, fontWeight: 700, display: "flex" }}>{v}</div>
      <div style={{ fontSize: 22, color: "#9fb0c8", display: "flex" }}>{b}</div>
    </div>);
  return new ImageResponse(
    (<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, background: "linear-gradient(160deg,#0e1726,#1b2f52)", color: "#eef2f8" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28 }}>
        <span style={{ color: "#7fb6f5" }}>EdgeCheck backtest, 2008–2026</span>
        {s.id !== "bh_spy" && <span style={{ color: kept ? "#53c556" : "#eb6263" }}>{kept ? "Made our list" : "Didn't make our list"}</span>}
      </div>
      <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.08, display: "flex" }}>{`Does the ${s.name} strategy work?`}</div>
      <div style={{ display: "flex", gap: 24 }}>
        {stat("Return per year", p(s.stats.cagr), `S&P 500 ${p(spy.stats.cagr)}`)}
        {stat("Worst fall", p(s.stats.maxdd, 0), `S&P 500 ${p(spy.stats.maxdd, 0)}`)}
        {stat("Sharpe ratio", s.stats.sharpe.toFixed(2), `S&P 500 ${spy.stats.sharpe.toFixed(2)}`)}
      </div>
    </div>), size);
}
