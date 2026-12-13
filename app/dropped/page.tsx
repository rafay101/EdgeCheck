import Link from "next/link";
import { dropped, graveyard, spy, pct, num } from "@/lib/data";

export const metadata = { title: "What failed, and why | EdgeCheck" };

export default function Dropped() {
  const rows = [...dropped].sort((a, b) => b.stats.sharpe - a.stats.sharpe);
  return (
    <div className="wrap">
      <div className="phead narrow">
        <div className="kicker">The graveyard</div>
        <h1>{dropped.length} strategies that didn&apos;t make the cut</h1>
        <p className="lead">Many of these are sold as courses, indicators or screeners. Over 18 years with costs, each either lost to simply holding the S&amp;P 500 on a risk-adjusted basis, only worked in one period, or still fell too far in a crash. They are listed best first.</p>
      </div>
      <div className="card tcard scroll">
        <table>
          <thead><tr><th>Strategy</th><th className="n">Return / yr</th><th className="n">Sharpe</th><th className="n">Worst fall</th><th className="n">2017–26</th><th>Why it was dropped</th></tr></thead>
          <tbody>
            <tr className="hl"><td><Link href="/s/bh_spy/">S&amp;P 500 buy &amp; hold</Link></td><td className="n">{pct(spy.stats.cagr)}</td><td className="n">{num(spy.stats.sharpe)}</td><td className="n">{pct(spy.stats.maxdd, 0)}</td><td className="n">{pct(spy.halves[1]?.cagr)}</td><td className="wrap-cell">The benchmark.</td></tr>
            {rows.map((s) => {
              const g = graveyard[s.id];
              return (
                <tr key={s.id}>
                  <td className="wrap-cell" style={{ minWidth: 180 }}><b>{s.name}</b><div className="tiny muted">{s.family} · {s.origin}</div></td>
                  <td className="n">{pct(s.stats.cagr)}</td><td className="n">{num(s.stats.sharpe)}</td><td className="n">{pct(s.stats.maxdd, 0)}</td><td className="n">{pct(s.halves[1]?.cagr)}</td>
                  <td className="wrap-cell small">{g?.reason}{g?.evidence && <> <a href={g.evidence.url} target="_blank" rel="noopener noreferrer" title={g.evidence.text}>{g.evidence.source} ↗</a></>}<div className="tiny muted" style={{ marginTop: 4 }}>Rule: {s.rules}</div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="small muted" style={{ marginTop: 14 }}>Single-market signals were also run on the Nasdaq 100, small caps and 12 individual stocks; results on SPY are shown here. The Nasdaq trend ensemble is measured against the Nasdaq 100 rather than the S&amp;P 500.</p>
    </div>
  );
}
