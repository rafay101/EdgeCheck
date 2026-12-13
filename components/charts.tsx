"use client";
import { useMemo, useRef, useState } from "react";

export type Series = { label: string; color: string; values: (number | null)[]; dash?: boolean; area?: boolean; width?: number };

const fmtDate = (d: string) => {
  const [y, m, day] = d.split("-");
  const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(m) - 1];
  return day ? `${Number(day)} ${mon} ${y}` : `${mon} ${y}`;
};

function useHover(n: number, W: number, L: number, R: number) {
  const ref = useRef<SVGSVGElement>(null);
  const [hi, setHi] = useState<number | null>(null);
  const onMove = (e: React.PointerEvent) => {
    const box = ref.current!.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    setHi(Math.max(0, Math.min(n - 1, Math.round(((px - L) / (W - L - R)) * (n - 1)))));
  };
  return { ref, hi, onMove, onLeave: () => setHi(null) };
}

/** Time-series chart: lines or areas over shared dates, optional log scale, optional exposure band, hover crosshair + tooltip. */
export function TimeChart({ dates, series, log = false, fmt, height = 300, band, bandLabel, endLabels = true, zero = false, refLine, title }: {
  dates: string[]; series: Series[]; log?: boolean; fmt: "money" | "pct" | "pct0" | "num"; height?: number; band?: number[]; bandLabel?: string;
  endLabels?: boolean; zero?: boolean; refLine?: number; title: string;
}) {
  const W = 960, H = height, L = 56, R = endLabels ? 118 : 16, T = 12, B = 26;
  const n = dates.length;
  const { ref, hi, onMove, onLeave } = useHover(n, W, L, R);
  const f = (v: number) => fmt === "num" ? v.toLocaleString("en-GB", { maximumFractionDigits: v < 10 ? 3 : v < 1000 ? 1 : 0 }) : (fmt === "money" ? `${v >= 10 ? v.toFixed(1) : v.toFixed(2)}×` : `${(v * 100).toFixed(fmt === "pct0" ? 0 : 1)}%`);
  const vals = series.flatMap((s) => s.values.filter((v): v is number => v != null));
  let lo = Math.min(...vals, zero ? 0 : Infinity, refLine ?? Infinity), hv = Math.max(...vals, zero ? 0 : -Infinity, refLine ?? -Infinity);
  const tf = (v: number) => (log ? Math.log(v) : v);
  if (log) { lo *= 0.92; hv *= 1.06; } else { const pad = (hv - lo) * 0.06; lo -= pad; hv += pad; }
  const x = (i: number) => L + (i / (n - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (tf(v) - tf(lo)) / (tf(hv) - tf(lo))) * (H - T - B);
  const ticks = useMemo(() => {
    if (log) {
      const decs = Math.log10(hv / lo);
      const mults = decs > 2 ? [1] : decs > 1 ? [1, 3] : decs > 0.5 ? [1, 2, 5] : [1, 1.5, 2, 3, 4, 5, 6, 8];
      const out: number[] = [];
      for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hv)); e++) for (const m of (fmt === "num" && decs < 0.5 ? [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9] : mults)) { const t = +(m * Math.pow(10, e)).toPrecision(3); if (t > lo && t < hv) out.push(t); }
      return out;
    }
    const span = hv - lo, raw = span / 5, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw) ?? raw;
    const out: number[] = []; for (let t = Math.ceil(lo / step) * step; t <= hv; t += step) out.push(Math.round(t * 1e6) / 1e6);
    return out;
  }, [log, lo, hv]);
  const yearIdx = dates.map((d, i) => [d, i] as const).filter(([d], i) => i === 0 || d.slice(0, 4) !== dates[i - 1].slice(0, 4)).filter(([d]) => Number(d.slice(0, 4)) % 2 === 0);
  const path = (s: Series) => s.values.map((v, i) => (v == null ? "" : `${i === 0 || s.values[i - 1] == null ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)).join("");
  const base = y(zero ? 0 : lo);
  const areaPath = (s: Series) => `${path(s)}L${x(n - 1).toFixed(1)},${base}L${x(0)},${base}Z`;
  // end labels, nudged apart
  const ends = series.map((s) => { const v = [...s.values].reverse().find((q) => q != null) as number; return { s, v, y: y(v) }; }).sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 15) ends[k].y = ends[k - 1].y + 15;
  // exposure band as runs
  const runs: [number, number, number][] = [];
  if (band) { let st = 0; for (let i = 1; i <= n; i++) { if (i === n || Math.abs(band[i] - band[st]) > 0.05) { runs.push([st, i - 1, band[st]]); st = i; } } }
  return (
    <div className="chart">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={title} onPointerMove={onMove} onPointerLeave={onLeave} style={{ display: "block", touchAction: "pan-y" }}>
        <g opacity={0.13}>{runs.map(([a, b, v], k) => v > 0.02 && (
          <rect key={k} x={x(a)} y={T} width={Math.max(1, x(b) - x(a) + (W - L - R) / n)} height={H - T - B} fill="var(--c1)" opacity={Math.min(1, v)} />
        ))}</g>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={t === 0 ? "var(--axis)" : "var(--grid)"} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" className="tick">{f(t)}</text>
          </g>
        ))}
        {refLine != null && <line x1={L} x2={W - R} y1={y(refLine)} y2={y(refLine)} stroke="var(--ink-2)" strokeDasharray="2 4" />}
        {yearIdx.map(([d, i]) => <text key={d} x={x(i)} y={H - 7} textAnchor="middle" className="tick">{d.slice(0, 4)}</text>)}
        {series.filter((s) => s.area).map((s) => <path key={s.label + "a"} d={areaPath(s)} fill={s.color} opacity={0.18} />)}
        {series.map((s) => <path key={s.label} d={path(s)} fill="none" stroke={s.color} strokeWidth={s.width ?? 2} strokeDasharray={s.dash ? "5 4" : undefined} strokeLinejoin="round" />)}
        {endLabels && ends.map(({ s, v, y: yy }) => (
          <text key={s.label} x={W - R + 6} y={yy + 4} className="endlab"><tspan fontWeight={600}>{f(v)}</tspan> {s.label.length > 14 ? s.label.slice(0, 13) + "…" : s.label}</text>
        ))}
        {hi != null && (
          <g>
            <line x1={x(hi)} x2={x(hi)} y1={T} y2={H - B} stroke="var(--axis)" />
            {series.map((s) => s.values[hi] != null && <circle key={s.label} cx={x(hi)} cy={y(s.values[hi] as number)} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />)}
          </g>
        )}
      </svg>
      {hi != null && (
        <div className="tip" style={{ left: `${(x(hi) / W) * 100}%`, transform: hi > n / 2 ? "translateX(-108%)" : "translateX(8%)" }}>
          <div className="muted">{fmtDate(dates[hi])}</div>
          {series.map((s) => s.values[hi] != null && (
            <div key={s.label}><i className="sw" style={{ background: s.color }} />{s.label}: <b>{f(s.values[hi] as number)}</b></div>
          ))}
          {band && bandLabel && <div className="muted">{bandLabel}: {(band[hi] * 100).toFixed(0)}%</div>}
        </div>
      )}
    </div>
  );
}

/** Stacked area of holdings over time (month-end averages). Weights above 100% mean borrowing. */
export function Holdings({ dates, assets, colors, names, rows }: { dates: string[]; assets: string[]; colors: string[]; names: string[]; rows: number[][] }) {
  const W = 960, H = 260, L = 56, R = 16, T = 12, B = 26;
  const n = dates.length;
  const { ref, hi, onMove, onLeave } = useHover(n, W, L, R);
  const order = assets.map((a, k) => k).sort((a, b) => (assets[a] === "SHY" ? 1 : 0) - (assets[b] === "SHY" ? 1 : 0));
  const tot = rows.map((r) => order.reduce((s, k) => s + Math.max(0, r[k]), 0));
  const top = Math.max(1, ...tot);
  const x = (i: number) => L + (i / (n - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const cw = (W - L - R) / n;
  const xs = (i: number) => L + i * cw;
  const rects: { k: number; i: number; y0: number; y1: number }[] = [];
  for (let i = 0; i < n; i++) {
    let acc = 0;
    for (const k of order) { const v = Math.max(0, rows[i][k]); if (v > 0.001) rects.push({ k, i, y0: acc, y1: acc + v }); acc += v; }
  }
  const ticks = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5].filter((t) => t <= top + 1e-9);
  const yearIdx = dates.map((d, i) => [d, i] as const).filter(([d], i) => i > 0 && d.slice(0, 4) !== dates[i - 1].slice(0, 4) && Number(d.slice(0, 4)) % 2 === 0);
  return (
    <div className="chart">
      <div className="legend">{order.map((k) => <span key={k}><i className="sw" style={{ background: colors[k] }} />{names[k]}</span>)}</div>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Holdings over time" onPointerMove={onMove} onPointerLeave={onLeave} style={{ display: "block", touchAction: "pan-y" }}>
        {rects.map(({ k, i, y0, y1 }) => <rect key={`${k}-${i}`} x={xs(i)} y={y(y1)} width={cw + 0.4} height={Math.max(0, y(y0) - y(y1))} fill={colors[k]} opacity={assets[k] === "SHY" ? 0.75 : 0.9} />)}
        {ticks.map((t) => (
          <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={t === 1 ? "var(--ink-2)" : "var(--grid)"} strokeDasharray={t === 1 ? "2 4" : undefined} opacity={t === 1 ? 1 : 0.6} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" className="tick">{t * 100}%</text></g>
        ))}
        {yearIdx.map(([d, i]) => <text key={d} x={x(i)} y={H - 7} textAnchor="middle" className="tick">{d.slice(0, 4)}</text>)}
        {hi != null && <rect x={xs(hi)} y={T} width={cw} height={H - T - B} fill="none" stroke="var(--ink)" strokeWidth={1} />}
      </svg>
      {hi != null && (
        <div className="tip" style={{ left: `${(x(hi) / W) * 100}%`, transform: hi > n / 2 ? "translateX(-108%)" : "translateX(8%)" }}>
          <div className="muted">{fmtDate(dates[hi])}</div>
          {order.filter((k) => Math.abs(rows[hi][k]) > 0.005).map((k) => (
            <div key={k}><i className="sw" style={{ background: colors[k] }} />{names[k]}: <b>{(rows[hi][k] * 100).toFixed(0)}%</b></div>
          ))}
          {tot[hi] > 1.01 && <div className="muted">Borrowed: {((tot[hi] - 1) * 100).toFixed(0)}%</div>}
        </div>
      )}
    </div>
  );
}

/** Calendar-year returns: paired bars, strategy vs S&P 500. */
export function AnnualBars({ rows, aLabel, bLabel }: { rows: [number, number, number][]; aLabel: string; bLabel: string }) {
  const W = 960, H = 280, L = 56, R = 12, T = 14, B = 26;
  const [hi, setHi] = useState<number | null>(null);
  const vals = rows.flatMap((r) => [r[1], r[2]]);
  const lo = Math.min(0, ...vals) * 1.1, hv = Math.max(0, ...vals) * 1.1;
  const y = (v: number) => T + (1 - (v - lo) / (hv - lo)) * (H - T - B);
  const slot = (W - L - R) / rows.length, bw = Math.min(16, slot / 2 - 3);
  const ticks = [-0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5].filter((t) => t >= lo && t <= hv);
  return (
    <div className="chart">
      <div className="legend"><span><i className="sw" style={{ background: "var(--c1)" }} />{aLabel}</span><span><i className="sw" style={{ background: "var(--c2)" }} />{bLabel}</span></div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Calendar-year returns" onPointerLeave={() => setHi(null)} style={{ display: "block" }}>
        {ticks.map((t) => (
          <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={t === 0 ? "var(--axis)" : "var(--grid)"} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" className="tick">{Math.round(t * 100)}%</text></g>
        ))}
        {rows.map(([yr, a, b], i) => {
          const cx = L + slot * i + slot / 2;
          const bar = (v: number, dx: number, c: string) => {
            const y0 = y(0), y1 = y(v), top = Math.min(y0, y1), h = Math.max(1, Math.abs(y1 - y0));
            return <rect x={cx + dx} y={top} width={bw} height={h} rx={3} fill={c} />;
          };
          return (
            <g key={yr} onPointerEnter={() => setHi(i)}>
              <rect x={L + slot * i} y={T} width={slot} height={H - T - B} fill={hi === i ? "var(--grid)" : "transparent"} opacity={0.5} />
              {bar(a, -bw - 1, "var(--c1)")}{bar(b, 1, "var(--c2)")}
              <text x={cx} y={H - 7} textAnchor="middle" className="tick">{rows.length > 14 ? `'${String(yr).slice(2)}` : yr}</text>
            </g>
          );
        })}
      </svg>
      {hi != null && (
        <div className="tip" style={{ left: `${((L + ((W - L - R) / rows.length) * (hi + 0.5)) / W) * 100}%`, top: 30, transform: hi > rows.length / 2 ? "translateX(-108%)" : "translateX(8%)" }}>
          <div className="muted">{rows[hi][0]}{hi === 0 ? " (from June)" : ""}</div>
          <div><i className="sw" style={{ background: "var(--c1)" }} />{aLabel}: <b>{(rows[hi][1] * 100).toFixed(1)}%</b></div>
          <div><i className="sw" style={{ background: "var(--c2)" }} />{bLabel}: <b>{(rows[hi][2] * 100).toFixed(1)}%</b></div>
        </div>
      )}
    </div>
  );
}

/** Risk/return map: annual return vs worst fall for every kept strategy. */
export function RiskMap({ points }: { points: { id: string; name: string; cagr: number; maxdd: number; sharpe: number; spy?: boolean; group: string }[] }) {
  const W = 960, H = 420, L = 60, R = 24, T = 20, B = 44;
  const [hi, setHi] = useState<string | null>(null);
  const xs = points.map((p) => -p.maxdd), ys = points.map((p) => p.cagr);
  const x0 = 0.1, x1 = Math.max(...xs) * 1.06, y0 = Math.floor(Math.min(...ys) * 50) / 50 - 0.01, y1 = Math.max(...ys) + 0.012;
  const x = (v: number) => L + ((v - x0) / (x1 - x0)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const gc: Record<string, string> = { return: "var(--c1)", smooth: "var(--c3)", defend: "var(--c7)", spy: "var(--c2)" };
  const p = points.find((q) => q.id === hi);
  // place labels greedily, right then left of each dot; skip a label that would collide (it still shows on hover)
  const placed: [number, number, number, number][] = points.map((q) => [x(-q.maxdd) - 9, y(q.cagr) - 9, x(-q.maxdd) + 9, y(q.cagr) + 9]);
  const labels = new Map<string, { x: number; anchor: "start" | "end" }>();
  for (const q of [...points].sort((a, b) => b.cagr - a.cagr)) {
    const w = q.name.length * 6.4, cx = x(-q.maxdd), cy = y(q.cagr);
    for (const side of [1, -1] as const) {
      const bx0 = side === 1 ? cx + 12 : cx - 12 - w, box: [number, number, number, number] = [bx0, cy - 8, bx0 + w, cy + 8];
      if (box[0] < L || box[2] > W - 4) continue;
      if (placed.some((o) => !(box[2] < o[0] || box[0] > o[2] || box[3] < o[1] || box[1] > o[3]))) continue;
      placed.push(box); labels.set(q.id, { x: side === 1 ? cx + 12 : cx - 12, anchor: side === 1 ? "start" : "end" }); break;
    }
  }
  return (
    <div className="chart">
      <div className="legend">
        <span><i className="dot" style={{ background: gc.return }} />Kept up with the market</span><span><i className="dot" style={{ background: gc.smooth }} />Smoother ride</span>
        <span><i className="dot" style={{ background: gc.defend }} />Defensive</span><span><i className="dot" style={{ background: gc.spy }} />S&amp;P 500</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Return against worst fall" style={{ display: "block" }}>
        {[0.1, 0.2, 0.3, 0.4, 0.5].filter((t) => t <= x1).map((t) => (
          <g key={t}><line x1={x(t)} x2={x(t)} y1={T} y2={H - B} stroke="var(--grid)" /><text x={x(t)} y={H - B + 16} textAnchor="middle" className="tick">-{t * 100}%</text></g>
        ))}
        {[0.04, 0.06, 0.08, 0.1, 0.12].filter((t) => t >= y0 && t <= y1).map((t) => (
          <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--grid)" /><text x={L - 8} y={y(t) + 4} textAnchor="end" className="tick">{t * 100}%</text></g>
        ))}
        <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" className="axlab">Worst fall from a peak, 2008–2026 (further right = deeper crash)</text>
        <text x={14} y={(T + H - B) / 2} textAnchor="middle" className="axlab" transform={`rotate(-90 14 ${(T + H - B) / 2})`}>Return per year</text>
        {points.map((q) => {
          const c = q.spy ? gc.spy : gc[q.group];
          return (
            <a key={q.id} href={`/s/${q.id}/`} onPointerEnter={() => setHi(q.id)} onPointerLeave={() => setHi(null)}>
              <circle cx={x(-q.maxdd)} cy={y(q.cagr)} r={hi === q.id ? 10 : 8} fill={c} stroke="var(--surface)" strokeWidth={2} />
              {labels.has(q.id) && <text x={labels.get(q.id)!.x} y={y(q.cagr) + 4} textAnchor={labels.get(q.id)!.anchor} className="ptlab">{q.name}</text>}
            </a>
          );
        })}
      </svg>
      {p && (
        <div className="tip" style={{ left: `${(x(-p.maxdd) / W) * 100}%`, top: `${(y(p.cagr) / H) * 100}%`, transform: -p.maxdd > (x0 + x1) / 2 ? "translate(-108%, -50%)" : "translate(8%, -120%)" }}>
          <b>{p.name}</b>
          <div>Return {(p.cagr * 100).toFixed(1)}% a year</div>
          <div>Worst fall {(p.maxdd * 100).toFixed(0)}%</div>
          <div>Sharpe {p.sharpe.toFixed(2)}</div>
        </div>
      )}
    </div>
  );
}
