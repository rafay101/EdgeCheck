"use client";
import { useMemo, useRef, useState } from "react";

type Pt = [string, number];

/** Growth of $1, log scale, strategy vs benchmark. Hover crosshair + tooltip. */
export default function Chart({ a, b, aLabel, bLabel }: { a: Pt[]; b: Pt[]; aLabel: string; bLabel: string }) {
  const W = 960, H = 320, L = 52, R = 110, T = 14, B = 28;
  const ref = useRef<SVGSVGElement>(null);
  const [hi, setHi] = useState<number | null>(null);
  const bm = useMemo(() => new Map(b), [b]);
  const rows = useMemo(() => a.map(([d, v]) => ({ d, a: v, b: bm.get(d) ?? null })), [a, bm]);
  const vals = rows.flatMap((r) => [r.a, r.b ?? r.a]);
  const lo = Math.log(Math.min(...vals) * 0.95), hiV = Math.log(Math.max(...vals) * 1.05);
  const x = (i: number) => L + (i / (rows.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (Math.log(v) - lo) / (hiV - lo)) * (H - T - B);
  const path = (k: "a" | "b") => rows.map((r, i) => (r[k] == null ? "" : `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(r[k] as number).toFixed(1)}`)).join("");
  const ticks = [0.5, 1, 1.5, 2, 3, 4, 6, 8, 12].filter((t) => Math.log(t) > lo && Math.log(t) < hiV);
  const years = rows.map((r, i) => [r.d, i] as const).filter(([d]) => d.endsWith("-01") && Number(d.slice(0, 4)) % 3 === 0);
  const last = rows[rows.length - 1];
  const onMove = (e: React.PointerEvent) => {
    const box = ref.current!.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    setHi(Math.max(0, Math.min(rows.length - 1, Math.round(((px - L) / (W - L - R)) * (rows.length - 1)))));
  };
  const h = hi != null ? rows[hi] : null;
  const money = (v: number) => `$${v.toFixed(2)}`;
  return (
    <div className="card" style={{ position: "relative" }}>
      <div className="legend">
        <span><i style={{ borderColor: "var(--s1)" }} />{aLabel}</span>
        <span><i style={{ borderColor: "var(--s2)", borderTopStyle: "dashed" }} />{bLabel}</span>
        <span>Growth of $1, log scale</span>
      </div>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Growth of $1: ${aLabel} vs ${bLabel}`}
        onPointerMove={onMove} onPointerLeave={() => setHi(null)} style={{ display: "block", touchAction: "none" }}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeWidth={1} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="var(--ink-2)">${t}</text>
          </g>
        ))}
        {years.map(([d, i]) => (
          <text key={d} x={x(i)} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--ink-2)">{d.slice(0, 4)}</text>
        ))}
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--axis)" />
        <path d={path("b")} fill="none" stroke="var(--s2)" strokeWidth={2} strokeDasharray="5 4" />
        <path d={path("a")} fill="none" stroke="var(--s1)" strokeWidth={2} />
        {(() => {
          let ya = y(last.a), yb = last.b != null ? y(last.b) : null;
          if (yb != null && Math.abs(ya - yb) < 16) { const mid = (ya + yb) / 2; if (ya <= yb) { ya = mid - 8; yb = mid + 8; } else { ya = mid + 8; yb = mid - 8; } }
          return (<>
            {yb != null && <text x={W - R + 6} y={yb + 4} fontSize={12} fill="var(--ink)">Holding {money(last.b as number)}</text>}
            <text x={W - R + 6} y={ya + 4} fontSize={12} fontWeight={600} fill="var(--ink)">Strategy {money(last.a)}</text>
          </>);
        })()}
        {h && hi != null && (
          <g>
            <line x1={x(hi)} x2={x(hi)} y1={T} y2={H - B} stroke="var(--axis)" />
            <circle cx={x(hi)} cy={y(h.a)} r={4} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} />
            {h.b != null && <circle cx={x(hi)} cy={y(h.b)} r={4} fill="var(--s2)" stroke="var(--surface)" strokeWidth={2} />}
          </g>
        )}
      </svg>
      {h && hi != null && (
        <div style={{ position: "absolute", top: 40, left: `${(x(hi) / W) * 100}%`, transform: hi > rows.length / 2 ? "translateX(-110%)" : "translateX(10%)",
          background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, padding: "6px 10px", fontSize: 13, pointerEvents: "none", whiteSpace: "nowrap" }}>
          <div className="muted">{h.d}</div>
          <div>{aLabel}: <b>{money(h.a)}</b></div>
          {h.b != null && <div>{bLabel}: <b>{money(h.b)}</b></div>}
        </div>
      )}
    </div>
  );
}
