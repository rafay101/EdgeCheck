import Link from "next/link";
import { analysis, viral, kept, spy, byId, pct, spct } from "@/lib/data";
import Signup from "@/components/Signup";

export const metadata = {
  title: "Hyped vs what actually worked, month by month | EdgeCheck",
  description: "Every month: how the trading strategies people hype online did against the ones that passed our honest backtest, and against simply holding the S&P 500.",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function monthly(id: string) {
  const w = analysis[id]?.weekly; if (!w) return null;
  const ends = new Map<string, number>(); w.forEach((r) => ends.set(r[0].slice(0, 7), r[1]));
  const keys = [...ends.keys()].sort();
  const out: Record<string, number> = {};
  for (let i = 1; i < keys.length; i++) out[keys[i]] = ends.get(keys[i])! / ends.get(keys[i - 1])! - 1;
  return out;
}
const HYPED = ["v_tqqq", "v_tqqq200", "v_hfea", "v_sso", "v_ema921", "v_macdrsi", "v_dip10", "v_vix30", "v_high52", "v_rsi2q", "v_sector1", "golden", "macd", "rsi30", "patterns", "supertrend", "ichimoku"];

export default function Page() {
  const spyM = monthly("bh_spy")!;
  const last = Object.keys(spyM).sort().slice(-12);
  const end = analysis.bh_spy.weekly.at(-1)![0];
  const rows = (ids: string[]) => ids.map((id) => { const s = byId(id); const m = monthly(id); if (!s || !m) return null;
    const tot = last.reduce((a, k) => a * (1 + (m[k] ?? 0)), 1) - 1; return { s, m, tot }; }).filter(Boolean) as { s: NonNullable<ReturnType<typeof byId>>; m: Record<string, number>; tot: number }[];
  const hyped = rows(HYPED.filter((id) => viral.some((v) => v.id === id) || byId(id))).sort((a, b) => b.tot - a.tot);
  const good = rows(kept.map((k) => k.id)).sort((a, b) => b.tot - a.tot);
  const spyTot = last.reduce((a, k) => a * (1 + spyM[k]), 1) - 1;
  const avg = (r: typeof hyped, k: string) => r.reduce((a, x) => a + (x.m[k] ?? 0), 0) / r.length;
  const cell = (v: number | undefined) => { if (v == null) return <td className="n">–</td>; const a = Math.min(1, Math.abs(v) / 0.08); return <td className="n hm" style={{ background: `color-mix(in srgb, var(${v >= 0 ? "--good" : "--bad"}) ${Math.round(a * 32)}%, transparent)` }}>{(v * 100).toFixed(1)}</td>; };
  const label = (k: string) => `${MONTHS[+k.slice(5) - 1]}${k === end.slice(0, 7) ? "*" : ""}`;
  const Table = ({ title, r, note }: { title: string; r: typeof hyped; note: string }) => (
    <section style={{ marginTop: 28 }}>
      <h2>{title}</h2><p className="small muted">{note}</p>
      <div className="card scroll" style={{ padding: 0 }}><table className="mtable">
        <thead><tr><th>Strategy</th>{last.map((k) => <th key={k} className="n">{label(k)}</th>)}<th className="n">12 months</th></tr></thead>
        <tbody>
          {r.map(({ s, m, tot }) => <tr key={s.id}><td><Link href={`/s/${s.id}/`}>{s.name}</Link></td>{last.map((k) => <Cell key={k} v={m[k]} />)}<td className={`n ${tot >= spyTot ? "pos" : "neg"}`}><b>{spct(tot)}</b></td></tr>)}
          <tr className="avg"><td>Average of this group</td>{last.map((k) => <Cell key={k} v={avg(r, k)} />)}<td className="n">{spct(r.reduce((a, x) => a + x.tot, 0) / r.length)}</td></tr>
          <tr className="avg"><td>S&amp;P 500, just holding</td>{last.map((k) => <Cell key={k} v={spyM[k]} />)}<td className="n">{spct(spyTot)}</td></tr>
        </tbody></table></div>
    </section>);
  function Cell({ v }: { v?: number }) { return cell(v); }
  const wins = last.map((k) => ({ k, h: hyped.reduce((b, x) => ((x.m[k] ?? -9) > (b.m[k] ?? -9) ? x : b)), g: good.reduce((b, x) => ((x.m[k] ?? -9) > (b.m[k] ?? -9) ? x : b)) }));
  const beatH = hyped.filter((x) => x.tot > spyTot).length, beatG = good.filter((x) => x.tot > spyTot).length;
  return (
    <div className="wrap">
      <div className="phead narrow">
        <div className="kicker">Monthly scoreboard</div>
        <h1>Hyped vs what actually worked</h1>
        <p className="lead">The strategies people push on YouTube and TikTok, against the ones that passed our long-run tests, month by month over the last year. Monthly returns in %, to the {end} close.</p>
      </div>
      <div className="grid4" style={{ marginTop: 10 }}>
        <div className="tile"><div className="k">S&amp;P 500, last 12 months</div><div className="v">{spct(spyTot)}</div></div>
        <div className="tile"><div className="k">Hyped strategies that beat it</div><div className="v">{beatH} of {hyped.length}</div></div>
        <div className="tile"><div className="k">Our kept strategies that beat it</div><div className="v">{beatG} of {good.length}</div><div className="s">They aim for smaller falls, not higher returns</div></div>
        <div className="tile"><div className="k">Best hyped, 12 months</div><div className="v" style={{ fontSize: 20 }}>{hyped[0]?.s.name}</div><div className="s">{spct(hyped[0]?.tot)}</div></div>
      </div>
      <div className="callout" style={{ marginTop: 18 }}><b>Read this carefully.</b> One year proves nothing: leveraged funds top tables like this in rising markets and sink in falling ones. That is why our verdicts use 18 years and both halves of the data. This page shows what happened, not what to buy.</div>
      <Table title="The hyped strategies" r={hyped} note="Popular online, tested in full on their own pages. Most failed our long-run test." />
      <Table title="Strategies that passed our test" r={good} note="Chosen for better return per unit of risk and smaller worst falls over 18 years." />
      <section style={{ marginTop: 28 }}><h2>Winner of each month</h2>
        <div className="card scroll" style={{ padding: 0 }}><table><thead><tr><th>Month</th><th>Best hyped</th><th className="n"></th><th>Best of ours</th><th className="n"></th><th className="n">S&amp;P 500</th></tr></thead>
          <tbody>{[...wins].reverse().map((w) => <tr key={w.k}><td>{label(w.k)} {w.k.slice(0, 4)}</td><td>{w.h.s.name}</td><td className="n">{pct(w.h.m[w.k])}</td><td>{w.g.s.name}</td><td className="n">{pct(w.g.m[w.k])}</td><td className="n muted">{pct(spyM[w.k])}</td></tr>)}</tbody></table></div>
        <p className="tiny muted">* Month to date. Backtested results from daily closes with costs; leveraged funds are modelled. Not financial advice.</p>
      </section>
      <section style={{ marginTop: 40 }}><Signup /></section>
    </div>
  );
}
