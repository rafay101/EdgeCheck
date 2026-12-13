import { meta, pct } from "@/lib/data";

export const metadata = { title: "How we test | EdgeCheck" };

export default function Method() {
  return (
    <>
      <h1>How we test</h1>
      <p className="lead">Most strategy sites quote a win rate from one cherry-picked period. These are the rules we hold every strategy to, including our own ideas.</p>
      <h2>The setup</h2>
      <ul className="tight">
        <li><b>Period:</b> {meta.start} to {meta.end}, daily prices adjusted for dividends and splits. That includes the 2008 crash, 2020 and 2022.</li>
        <li><b>Costs:</b> {pct(meta.cost, 1)} on every unit bought or sold. Overnight trading assumes 0.02% per side, which is generous.</li>
        <li><b>Cash:</b> money not invested earns short-term US Treasuries (SHY), so sitting out is not free and not penalised.</li>
        <li><b>Timing:</b> signals are computed at the close and act at that close. This flatters short-term rules a little; entering at the next open is usually worse.</li>
        <li><b>Benchmark:</b> buy and hold of the same market over the same dates. A strategy that does not beat doing nothing is not worth the effort.</li>
      </ul>
      <h2>Is it real or is it luck?</h2>
      <ul className="tight">
        <li><b>Two halves:</b> every result is split at {meta.split.slice(0, 7)}. A rule only earns "Beat holding" or "Smoother ride" if it holds up in both halves.</li>
        <li><b>Luck-adjusted score:</b> we tried {meta.n_trials} strategy and market combinations. The more you try, the better the best one looks by chance. The deflated Sharpe ratio (Bailey and López de Prado, 2014) estimates the chance a result is genuine after that search. Below 95% means we cannot rule out luck.</li>
        <li><b>Rules fixed in advance:</b> published strategies use their published settings. We did not tune them on this data.</li>
        <li><b>Many markets:</b> single-market signals are also run on QQQ, IWM and 12 stocks from large, mid and small caps.</li>
      </ul>
      <h2>Known limits</h2>
      <ul className="tight">
        <li>Stocks were picked by today&apos;s size, so this sample has survivorship bias: the small caps are mostly companies that shrank, and failed companies are missing.</li>
        <li>ETF history starts in the 2000s, so this is one long test, not a century. Bull markets (2009–2021) dominate it.</li>
        <li>Chart-pattern detection is our own trendline fit, not any vendor&apos;s exact detector. Pattern trades exit at the close, not at the stop price.</li>
        <li>No taxes, slippage beyond the cost above, or borrowing costs.</li>
      </ul>
      <h2>What we&apos;d want any strategy site to show</h2>
      <p>The rule in full, the trade count, costs, a benchmark, an out-of-sample period, the worst drop, and how many variants were tried. A win rate on its own tells you nothing: a 70% win rate with small wins and large losses loses money.</p>
      <p className="muted small">Code: the backtest engine is Python in the <code>backtest/</code> folder of this site&apos;s repository. Run <code>npm run backtest</code> to refresh the data.</p>
    </>
  );
}
