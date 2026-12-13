export const metadata = { title: "What the research says | EdgeCheck" };

export default function Research() {
  return (
    <>
      <h1>What the research says</h1>
      <p className="lead">A summary of published evidence on the strategies tested here, gathered in December 2026. Our own results agree with it closely.</p>

      <h2>Popular indicator signals</h2>
      <ul className="tight">
        <li><b>Testing many rules finds false winners.</b> Sullivan, Timmermann and White (1999) tested 7,846 technical rules on the Dow. The best looked excellent in-sample but was not significant once corrected for the search, and failed out of sample.</li>
        <li><b>The edge has faded.</b> A 2023 study of 6,406 rules on 41 stock indices found almost no predictability in developed markets after 2002, and edges vanished at 0.20–0.25% costs per trade.</li>
        <li><b>Golden cross</b> on the S&amp;P 500 roughly matched buy and hold on return with much smaller drawdowns in long tests. It is a crash filter, not a return booster.</li>
        <li><b>Bollinger Bands:</b> the average daily edge fell from 0.45% before 1983 to about zero after 2001, tracking the indicator&apos;s popularity.</li>
        <li><b>Candlestick patterns</b> showed no predictive power in large US stocks (Marshall, Young and Rose, 2006).</li>
      </ul>

      <h2>Chart patterns (the TradingPal approach)</h2>
      <p>Lo, Mamaysky and Wang (2000) found some patterns carry a little information but did not show net trading profit. A pre-registered QuanterLab study of every S&amp;P 500 stock from 2006 to 2025 found buying the &quot;squeeze&quot; breakout turned $1 into $0.37 and a plain 20-day breakout into $0.70, while SPY turned $1 into about $5.</p>
      <p>Our own test of 757 pattern breakouts (triangles, wedges, pennants, trendlines) on 12 stocks over 10 years found they beat a random entry with the same holding period by about 0.4% per trade, which is indistinguishable from luck. No single pattern type was significant.</p>

      <h2>Mean reversion and calendar effects</h2>
      <ul className="tight">
        <li><b>RSI(2) on SPY</b> is decaying: its gross edge per trade fell from about +0.55% to +0.10% across three periods since 1993. On single stocks it broke even only at costs below about 0.10% per side.</li>
        <li><b>Internal bar strength</b> results depend on trading at the signal&apos;s own close; entering at the next open wiped out the edge in one study.</li>
        <li><b>Pre-FOMC drift</b> has largely disappeared since 2015 (Kurov and others).</li>
        <li><b>Overnight returns</b> exceed daytime returns on paper, but trading them daily costs more than they earn; the NightShares overnight ETFs closed within about a year.</li>
        <li><b>Turn of the month</b> in its classic form has faded in US ETFs. <b>Sell in May</b> showed up across many markets to 2012, but not significantly in the US alone.</li>
      </ul>

      <h2>Trend following and momentum allocation</h2>
      <ul className="tight">
        <li><b>Faber&apos;s 10-month rule</b> (2007) reported equity-like returns with far smaller drawdowns from 1973. After publication it won only 3 of 7 years to 2012; much of its edge came from avoiding 2008.</li>
        <li><b>Time-series momentum</b> looks weaker under scrutiny: Huang and others (2020) found most assets individually insignificant out of sample.</li>
        <li><b>Volatility targeting</b> does not reliably beat unmanaged portfolios in real-time tests across 103 strategies (Cederburg and others, 2020).</li>
        <li><b>Dual momentum</b> results swing a lot with the exact settings; in a sweep of 1,226 variants the original beat alternatives only 61% of the time, mostly luck.</li>
        <li><b>Published anomalies</b> lose about 58% of their returns after publication on average (McLean and Pontiff, 2016).</li>
      </ul>

      <h2>The bottom line</h2>
      <div className="note">
        Simple rules can make investing calmer, mostly by stepping aside during long crashes. Almost none add return over holding a broad index fund once you count costs, the time spent in cash and the number of ideas tried.
        Be wary of any site, ours included, that shows a high win rate without these checks.
      </div>
    </>
  );
}
