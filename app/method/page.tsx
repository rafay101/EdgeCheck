import Link from "next/link";
import { meta, pct, kept, all } from "@/lib/data";

export const metadata = { title: "How we test | EdgeCheck" };

export default function Method() {
  return (
    <div className="wrap narrow prose">
      <div className="phead">
        <div className="kicker">Method</div>
        <h1>How we test, and why we dropped most strategies</h1>
        <p className="lead">Most strategy sites quote a win rate from one cherry-picked period. These are the rules every strategy here was held to, including our own ideas.</p>
      </div>
      <h2>The setup</h2>
      <ul>
        <li><b>Period:</b> {meta.start} to {meta.end}, daily prices adjusted for dividends and splits. That covers the 2008 crash, 2011, 2018, Covid, the 2022 bear market and the 2025 tariff shock.</li>
        <li><b>Costs:</b> {pct(meta.cost, 1)} on every unit bought or sold. Each strategy page also shows results at 0.25% and 0.5%.</li>
        <li><b>Cash:</b> money not invested earns short-term US Treasuries (SHY), so sitting out is neither free nor penalised.</li>
        <li><b>Borrowing:</b> the three strategies that use leverage pay the T-bill rate plus 0.5% a year on borrowed money.</li>
        <li><b>Timing:</b> signals are computed at the close and act at that close.</li>
        <li><b>Benchmark:</b> buying and holding the S&amp;P 500 (SPY) over the same dates.</li>
      </ul>
      <h2>Is it real or is it luck?</h2>
      <ul>
        <li><b>Two halves:</b> every result is split at {meta.split.slice(0, 7)}. The second half is the fairer test because it does not contain the 2008 crash.</li>
        <li><b>Designed blind:</b> the strategies we invented with leverage were tuned on {meta.start.slice(0, 4)}–{meta.split.slice(0, 4)} only, then run once on the later years.</li>
        <li><b>Luck-adjusted score:</b> we tried {meta.n_trials} strategy and market combinations. The more you try, the better the best one looks by chance. The deflated Sharpe ratio (Bailey and López de Prado, 2014) estimates the chance a result is genuine after that search. Below 95% means luck cannot be ruled out.</li>
        <li><b>Settings checks:</b> each strategy page reruns the rule with nearby settings. A real effect should not depend on one exact number.</li>
        <li><b>Rolling windows:</b> we compare every overlapping 5-year period, so a result cannot hinge on the start date.</li>
      </ul>
      <h2>Which strategies we kept</h2>
      <p>We tested {all.length - 1} strategies and kept {kept.length}. To stay, a strategy had to do all three of these over {meta.start.slice(0, 4)}–{meta.end.slice(0, 4)}:</p>
      <ol>
        <li>Beat the Sharpe ratio of the market it trades by at least 0.07 (the S&amp;P 500&apos;s 0.55, or the Nasdaq 100&apos;s 0.69 for the one Nasdaq strategy), so it gave clearly more return per unit of risk.</li>
        <li>Have a worst fall no more than two thirds as deep as the S&amp;P 500&apos;s 51%.</li>
        <li>Keep a Sharpe ratio above 0.4 in both halves, so it did not rely on one period.</li>
      </ol>
      <p>That is a deliberately modest bar. None of the {kept.length} beat the S&amp;P 500&apos;s return in the second half, so they are kept as ways to get a calmer ride, not as ways to beat the market. Everything else is on the <Link href="/dropped/">what failed</Link> page with the reason.</p>
      <h2>Known limits</h2>
      <ul>
        <li>ETF history starts in the 2000s, so this is one 18-year test, not a century. A long bull market (2009–2021) dominates it.</li>
        <li>The funds in the rotation strategies were chosen with hindsight; the Nasdaq 100 (QQQ) in particular had an exceptional run.</li>
        <li>Returns are in US dollars from US-listed ETFs. UK investors would use UCITS equivalents, and pound returns differ with the exchange rate.</li>
        <li>No taxes. Rotation and timing strategies belong inside an ISA or SIPP to avoid capital gains tax on frequent switches.</li>
      </ul>
      <p className="small muted">Code: the Python backtest engine is in the <code>backtest/</code> folder of this site&apos;s repository.</p>
    </div>
  );
}
