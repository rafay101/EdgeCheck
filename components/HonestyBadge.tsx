import type { Honesty } from "@/lib/community";
export default function HonestyBadge({ h, big = false }: { h: Honesty; big?: boolean }) {
  const cls = h.label === "Robust" ? "good" : h.label === "Mixed" ? "warn" : "bad";
  return <span className={`badge ${cls}`} title="Honesty score: how much the backtest can be trusted" style={big ? { fontSize: 14, padding: "4px 12px" } : undefined}>{h.label} · {h.score}/100</span>;
}
