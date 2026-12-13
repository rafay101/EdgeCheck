import Link from "next/link";
import { all, spy, isKept, groupOf, explainers, pct, num, meta } from "@/lib/data";

export const metadata = { title: "Every trading strategy we backtested, A to Z | EdgeCheck", description: `All ${all.length - 1} trading strategies EdgeCheck tested on 2008–2026 data with costs, from golden crosses and RSI to HFEA and TQQQ, with an honest verdict on each.` };

export default function Index() {
  const rows = all.filter((s) => s.id !== "bh_spy").sort((a, b) => a.name.localeCompare(b.name));
  const tag = (id: string) => (isKept(id) ? { t: "Kept", c: "var(--good)" } : { t: "Not kept", c: "var(--bad)" });
  return (
    <div className="wrap">
      <div className="phead narrow">
        <div className="kicker">The full list</div>
        <h1>Every strategy we tested</h1>
        <p className="lead">{rows.length} strategies, each run on {meta.start.slice(0, 4)}–{meta.end.slice(0, 4)} data with trading costs, each with its own page. The S&amp;P 500 made {pct(spy.stats.cagr)} a year with a worst fall of {pct(spy.stats.maxdd, 0)} over the same years.</p>
      </div>
      <div className="card tcard scroll">
        <table>
          <thead><tr><th>Strategy</th><th>Verdict</th><th className="n">Return / yr</th><th className="n">Sharpe</th><th className="n">Worst fall</th><th className="n">2017–26</th></tr></thead>
          <tbody>
            {rows.map((s) => {
              const t = tag(s.id);
              return (
                <tr key={s.id}>
                  <td className="wrap-cell" style={{ minWidth: 240 }}><Link href={`/s/${s.id}/`}><b>{s.name}</b></Link><div className="tiny muted">{explainers[s.id]?.tagline}</div></td>
                  <td><span className="verdict-dot" style={{ background: t.c }} />{t.t}{groupOf(s.id) ? <span className="tiny muted"> · {groupOf(s.id)!.title}</span> : s.viral ? <span className="tiny muted"> · viral</span> : null}</td>
                  <td className="n">{pct(s.stats.cagr)}</td><td className="n">{num(s.stats.sharpe)}</td><td className="n">{pct(s.stats.maxdd, 0)}</td><td className="n">{pct(s.halves[1]?.cagr)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
