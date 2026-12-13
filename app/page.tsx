import { Suspense } from "react";
import Link from "next/link";
import Screener from "@/components/Screener";
import { strategies, meta, pct, num } from "@/lib/data";

export default function Home() {
  const tested = strategies.filter((s) => s.verdict !== "Benchmark");
  const spy = strategies.find((s) => s.id === "bh_spy")!;
  const beat = tested.filter((s) => s.verdict === "Beat holding").length;
  const smoother = tested.filter((s) => s.verdict.startsWith("Smoother")).length;
  const best = [...tested].sort((a, b) => b.stats.sharpe - a.stats.sharpe)[0];
  const maxDsr = Math.max(...tested.map((s) => s.dsr));
  return (
    <>
      <h1>Which trading strategies actually work?</h1>
      <p className="lead">
        We backtested {tested.length} strategies, from YouTube favourites to academic papers and a few ideas of our own, on {meta.start.slice(0, 4)}–{meta.end.slice(0, 4)} data
        with trading costs, a two-period out-of-sample check and a luck adjustment. Most screeners show you win rates. We show you whether a rule beat just holding the market.
      </p>
      <div className="grid3">
        <div className="card tile"><div className="k">Beat buy &amp; hold in both halves</div><div className="v">{beat} of {tested.length}</div><div className="s">Higher return and better risk-adjusted return</div></div>
        <div className="card tile"><div className="k">Gave a smoother ride</div><div className="v">{smoother}</div><div className="s">Better Sharpe and smaller crashes, lower return</div></div>
        <div className="card tile"><div className="k">Best Sharpe ratio</div><div className="v">{num(best.stats.sharpe)}</div><div className="s"><Link href={`/s/${best.id}/`}>{best.name}</Link> vs {num(spy.stats.sharpe)} for the S&amp;P 500</div></div>
        <div className="card tile"><div className="k">Highest luck-adjusted score</div><div className="v">{pct(maxDsr, 0)}</div><div className="s">None reach the 95% needed to rule out luck</div></div>
      </div>
      <div className="note">
        <b>The short answer:</b> no strategy here beat simply holding the S&amp;P 500 on returns. The best ones, such as momentum rotation and volatility targeting,
        roughly matched or slightly trailed its return with crashes less than half as deep. Popular indicator signals (RSI, MACD, Bollinger, Stochastic) and calendar tricks mostly did worse.
        Read <Link href="/method/">how we test</Link> before trusting any number, ours included.
      </div>
      <h2>Strategy screener</h2>
      <Suspense fallback={<p className="muted">Loading…</p>}><Screener /></Suspense>
    </>
  );
}
