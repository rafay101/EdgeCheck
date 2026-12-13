/** Average return by calendar month, with the share of years each month rose. Server-rendered SVG. */
const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export default function MonthBars({ rows }: { rows: { avg: number; up: number; n: number }[] }) {
  const W = 960, H = 220, L = 48, R = 12, T = 14, B = 44;
  const mx = Math.max(0.005, ...rows.map((r) => Math.abs(r.avg))) * 1.15;
  const y = (v: number) => T + (1 - (v + mx) / (2 * mx)) * (H - T - B);
  const bw = (W - L - R) / 12;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Average return by calendar month" style={{ display: "block" }}>
      {[-mx / 1.15, 0, mx / 1.15].map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={t === 0 ? "var(--axis)" : "var(--grid)"} /><text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize={12} fill="var(--ink-2)">{(t * 100).toFixed(1)}%</text></g>)}
      {rows.map((r, i) => {
        const x = L + i * bw + bw * 0.2, w = bw * 0.6, top = y(Math.max(0, r.avg)), h = Math.max(1, Math.abs(y(r.avg) - y(0)));
        return <g key={i}><title>{`${M[i]}: average ${(r.avg * 100).toFixed(2)}%, up in ${(r.up * 100).toFixed(0)}% of ${r.n} years`}</title>
          <rect x={x} y={top} width={w} height={h} rx={3} fill={r.avg >= 0 ? "var(--c1)" : "var(--c2)"} />
          <text x={x + w / 2} y={H - B + 16} textAnchor="middle" fontSize={12.5} fill="var(--ink-2)">{M[i]}</text>
          <text x={x + w / 2} y={H - B + 32} textAnchor="middle" fontSize={11.5} fontWeight={500} fill="var(--ink-2)">{(r.up * 100).toFixed(0)}% up</text></g>;
      })}
    </svg>
  );
}
