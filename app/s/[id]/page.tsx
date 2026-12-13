import Link from "next/link";
import { notFound } from "next/navigation";
import Chart from "@/components/Chart";
import { Verdict } from "@/components/Screener";
import { strategies, byId, meta, pct, num, VERDICT_INFO, type Stats } from "@/lib/data";

export function generateStaticParams() {
  return strategies.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const s = byId((await params).id);
  return { title: s ? `${s.name} backtest | EdgeCheck` : "EdgeCheck" };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const found = byId((await params).id);
  if (!found) notFound();
  const s = found;
  const bname = s.benchmark === "QQQ" ? "Nasdaq 100 (QQQ)" : "S&P 500 (SPY)";
  const rows: [string, (x: Stats | null) => string][] = [
    ["Return per year", (x) => pct(x?.cagr)],
    ["Sharpe ratio", (x) => num(x?.sharpe)],
    ["Worst drop", (x) => pct(x?.maxdd, 0)],
    ["Volatility", (x) => pct(x?.vol, 0)],
  ];
  return (
    <>
      <p className="small"><Link href="/">← All strategies</Link></p>
      <h1>{s.name}</h1>
      <p><Verdict v={s.verdict} /> <span className="muted small" style={{ marginLeft: 8 }}>{s.family} · {s.origin}</span></p>
      <p className="lead">{VERDICT_INFO[s.verdict]?.text}</p>

      {s.designed && (
        <div className="note">
          <b>Designed on EdgeCheck.</b> We chose this rule&apos;s settings from a small grid using {meta.start.slice(0, 4)}–{meta.split.slice(0, 4)} data only, then froze them.
          The {meta.split.slice(0, 4)}–{meta.end.slice(0, 4)} columns below are a true unseen test. Leverage is modelled as borrowing at the T-bill rate plus 0.5% a year.
        </div>
      )}
      <h2>The rule</h2>
      <div className="card">{s.rules}</div>

      <h2>Result vs {bname}</h2>
      <Chart a={s.curve} b={s.bench_curve} aLabel={s.name} bLabel={`${bname} buy & hold`} />

      <div className="card scroll" style={{ marginTop: 14, padding: 0 }}>
        <table>
          <thead>
            <tr><th></th><th className="n">Strategy, full</th><th className="n">Holding, full</th><th className="n">Strategy, {meta.start.slice(0, 4)}–{meta.split.slice(0, 4)}</th><th className="n">Holding</th><th className="n">Strategy, {meta.split.slice(0, 4)}–{meta.end.slice(0, 4)}</th><th className="n">Holding</th></tr>
          </thead>
          <tbody>
            {rows.map(([label, f]) => (
              <tr key={label}><td>{label}</td><td className="n"><b>{f(s.stats)}</b></td><td className="n">{f(s.bench)}</td><td className="n">{f(s.halves[0])}</td><td className="n">{f(s.bench_halves[0])}</td><td className="n">{f(s.halves[1])}</td><td className="n">{f(s.bench_halves[1])}</td></tr>
            ))}
            <tr><td>Luck-adjusted score (deflated Sharpe)</td><td className="n"><b>{pct(s.dsr, 0)}</b></td><td colSpan={5} className="muted small">95%+ would suggest a real edge after {meta.n_trials} trials</td></tr>
            {s.trades != null && <tr><td>Trades / entries</td><td className="n">{s.trades}</td><td colSpan={5} className="muted small">{s.exposure != null ? `invested ${pct(s.exposure, 0)} of the time` : ""}</td></tr>}
            {s.rebalances != null && <tr><td>Rebalances with trades</td><td className="n">{s.rebalances}</td><td colSpan={5}></td></tr>}
          </tbody>
        </table>
      </div>

      {s.per_asset && (
        <>
          <h2>Same rule on {s.per_asset.length} markets and stocks</h2>
          <p className="muted small">Beat buy &amp; hold on return in {s.beat_count} of {s.per_asset.length}; on Sharpe in {s.sharpe_beat_count} of {s.per_asset.length}. Stocks were chosen across large, mid and small caps by today&apos;s size, so the small caps are mostly companies that shrank.</p>
          <div className="card scroll" style={{ padding: 0 }}>
            <table>
              <thead><tr><th>Asset</th><th className="n">Years</th><th className="n">Return/yr</th><th className="n">Holding</th><th className="n">Sharpe</th><th className="n">Holding</th><th className="n">Worst drop</th><th className="n">Holding</th><th className="n">Trades</th><th className="n">Time in</th></tr></thead>
              <tbody>
                {s.per_asset.map((p) => (
                  <tr key={p.asset}>
                    <td>{p.asset}</td><td className="n">{p.years.toFixed(0)}</td>
                    <td className={`n ${p.cagr > p.bh_cagr ? "pos" : ""}`}>{pct(p.cagr)}</td><td className="n">{pct(p.bh_cagr)}</td>
                    <td className={`n ${p.sharpe > p.bh_sharpe ? "pos" : ""}`}>{num(p.sharpe)}</td><td className="n">{num(p.bh_sharpe)}</td>
                    <td className="n">{pct(p.maxdd, 0)}</td><td className="n">{pct(p.bh_maxdd, 0)}</td>
                    <td className="n">{p.trades}</td><td className="n">{pct(p.exposure, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <p className="muted small" style={{ marginTop: 20 }}>
        Costs: {pct(meta.cost, 1)} per trade side. Uninvested money earns short-term Treasuries (SHY). Signals act at the day&apos;s close. Data {meta.start} to {meta.end}. <Link href="/method/">Full method</Link>.
      </p>
    </>
  );
}
