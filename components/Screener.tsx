"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { strategies, pct, num, VERDICT_INFO, type Strategy } from "@/lib/data";

type F = { family?: string; origin?: string; verdict?: string; sort?: string; dir?: "asc" | "desc" };

const originGroup = (o: string) => (o.startsWith("New idea") ? "New idea" : o.startsWith("Retail") || o === "TradingPal-style" ? "Retail" : o === "Benchmark" || o === "Classic" ? "Benchmark" : "Published");
const enc = (f: F) => btoa(JSON.stringify(f)).replace(/=+$/, "");
const dec = (s: string | null): F => { try { return s ? JSON.parse(atob(s)) : {}; } catch { return {}; } };

const COLS: { k: string; label: string; get: (s: Strategy) => number }[] = [
  { k: "sharpe", label: "Sharpe", get: (s) => s.stats.sharpe },
  { k: "cagr", label: "Return/yr", get: (s) => s.stats.cagr },
  { k: "maxdd", label: "Worst drop", get: (s) => s.stats.maxdd },
  { k: "dsr", label: "Luck-adjusted", get: (s) => s.dsr },
];

export function Verdict({ v }: { v: string }) {
  const info = VERDICT_INFO[v] ?? { tone: "neutral", text: "" };
  const icon = { good: "▲", ok: "◆", warn: "●", bad: "▼", neutral: "■" }[info.tone];
  return <span className={`badge ${info.tone}`} title={info.text}>{icon} {v}</span>;
}

export default function Screener() {
  const sp = useSearchParams();
  const router = useRouter();
  const f = dec(sp.get("f"));
  const set = (patch: Partial<F>) => {
    const nf = { ...f, ...patch };
    (Object.keys(nf) as (keyof F)[]).forEach((k) => (nf[k] === "" || nf[k] == null) && delete nf[k]);
    router.replace(Object.keys(nf).length ? `/?f=${enc(nf)}` : "/", { scroll: false });
  };
  const families = [...new Set(strategies.map((s) => s.family))].sort();
  const verdicts = Object.keys(VERDICT_INFO);
  const sortCol = COLS.find((c) => c.k === (f.sort ?? "sharpe"))!;
  const rows = useMemo(() => {
    const r = strategies.filter((s) => (!f.family || s.family === f.family) && (!f.origin || originGroup(s.origin) === f.origin) && (!f.verdict || s.verdict === f.verdict));
    const dir = f.dir === "asc" ? 1 : -1;
    return r.sort((a, b) => dir * (sortCol.get(a) - sortCol.get(b)));
  }, [f.family, f.origin, f.verdict, f.dir, sortCol]);
  const share = () => navigator.clipboard?.writeText(window.location.href);

  return (
    <div>
      <div className="filters">
        <select value={f.family ?? ""} onChange={(e) => set({ family: e.target.value })} aria-label="Family">
          <option value="">All families</option>{families.map((x) => <option key={x}>{x}</option>)}
        </select>
        <select value={f.origin ?? ""} onChange={(e) => set({ origin: e.target.value })} aria-label="Source">
          <option value="">All sources</option>{["Published", "Retail", "New idea", "Benchmark"].map((x) => <option key={x}>{x}</option>)}
        </select>
        <select value={f.verdict ?? ""} onChange={(e) => set({ verdict: e.target.value })} aria-label="Verdict">
          <option value="">All verdicts</option>{verdicts.map((x) => <option key={x}>{x}</option>)}
        </select>
        <button onClick={() => router.replace("/", { scroll: false })}>Reset</button>
        <button onClick={share} title="Copy a link to this exact view">Copy link</button>
        <span className="muted small">{rows.length} strategies</span>
      </div>
      <div className="card scroll" style={{ padding: 0 }}>
        <table>
          <thead>
            <tr>
              <th>Strategy</th><th>Source</th><th>Verdict</th>
              {COLS.map((c) => (
                <th key={c.k} className="n sortable" onClick={() => set({ sort: c.k, dir: f.sort === c.k && f.dir !== "asc" ? "asc" : "desc" })}>
                  {c.label}{(f.sort ?? "sharpe") === c.k ? (f.dir === "asc" ? " ↑" : " ↓") : ""}
                </th>
              ))}
              <th className="n">vs holding</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => {
              const diff = s.stats.cagr - s.bench.cagr;
              return (
                <tr key={s.id}>
                  <td><Link href={`/s/${s.id}/`}>{s.name}</Link><div className="muted small">{s.family}</div></td>
                  <td className="small">{originGroup(s.origin)}</td>
                  <td><Verdict v={s.verdict} /></td>
                  <td className="n"><b>{num(s.stats.sharpe)}</b></td>
                  <td className="n">{pct(s.stats.cagr)}</td>
                  <td className="n">{pct(s.stats.maxdd, 0)}</td>
                  <td className="n">{pct(s.dsr, 0)}</td>
                  <td className={`n ${diff >= 0 ? "pos" : "neg"}`}>{diff >= 0 ? "+" : ""}{pct(diff)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted small">
        Sharpe = return per unit of risk above cash. Luck-adjusted = deflated Sharpe ratio: the chance the result is real after allowing for how many strategies we tried (95%+ would be convincing).
        "vs holding" = yearly return minus buy &amp; hold of the same market (SPY, or QQQ for the Nasdaq strategy).
      </p>
    </div>
  );
}
