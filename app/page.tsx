import Link from "next/link";
import Spark from "@/components/Spark";
import { RiskMap } from "@/components/charts";
import Signup from "@/components/Signup";
import LiveStrip from "@/components/LiveStrip";
import { ASSET_LIST } from "@/lib/markets";
import { GROUPS, all, kept, spy, dropped, viral, byId, explainers, analysis, failReason, meta, pct, num } from "@/lib/data";

export default function Home() {
  const tested = all.filter((s) => s.id !== "bh_spy").length;
  const points = [...kept.map((s) => ({ id: s.id, name: s.name, cagr: s.stats.cagr, maxdd: s.stats.maxdd, sharpe: s.stats.sharpe, group: GROUPS.find((g) => g.ids.includes(s.id))!.key })),
    { id: "bh_spy", name: "S&P 500 buy & hold", cagr: spy.stats.cagr, maxdd: spy.stats.maxdd, sharpe: spy.stats.sharpe, spy: true, group: "spy" }];
  const bestDd = [...kept].filter((s) => s.stats.cagr > 0.105).sort((a, b) => b.stats.maxdd - a.stats.maxdd)[0];
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="kicker">Backtester, paper broker and strategy research</div>
            <h1 className="big">Test a trading idea before you put money on it</h1>
            <p className="lead">
              Run any rule over {Number(meta.end.slice(0, 4)) - Number(meta.start.slice(0, 4))} years of prices with costs included, then trade it with
              $100,000 of paper money on live prices. We have already tested {tested} popular strategies. {kept.length} passed.
            </p>
            <div className="ctas">
              <Link href="/backtest/" className="cta primary">Backtest a rule</Link>
              <Link href="/trade/" className="cta ghost">Open a paper account</Link>
            </div>
          </div>
          <div>
            <LiveStrip />
            <div className="livenote">Prices delayed up to 15 minutes. Click one to trade it on paper.</div>
          </div>
        </div>
      </section>

      <div className="wrap">
        <div className="tools3">
          <Link href="/backtest/" className="card tool"><div className="num">1 · Backtest</div><h3>See how a rule did since 2008</h3><p>Moving averages, RSI, dips and momentum on {ASSET_LIST.length} markets. You get both halves of the test, every crash and a trade-by-trade list.</p><span className="go">Open the backtester</span></Link>
          <Link href="/trade/" className="card tool"><div className="num">2 · Paper trade</div><h3>Trade it live with fake money</h3><p>Market, limit and stop orders, shorts and margin on stocks, gold, silver, Bitcoin and forex. Your account tracks P&amp;L every day.</p><span className="go">Start trading</span></Link>
          <Link href="/strategies/" className="card tool"><div className="num">3 · Compare</div><h3>Check it against what we found</h3><p>{tested} strategies from YouTube, Reddit and research papers, each with its rules, its record in every crash and why it passed or failed.</p><span className="go">Browse strategies</span></Link>
        </div>

        <section>
          <h2>What {tested} backtests told us</h2>
          <div className="findings">
            <div className="card flat"><div className="hstat-v">{kept.length}<small> of {tested}</small></div><p className="small muted">strategies passed. The other {dropped.length} are on the <Link href="/dropped/">what failed</Link> page.</p></div>
            <div className="card flat"><div className="hstat-v">{pct(spy.stats.cagr)}<small> a year</small></div><p className="small muted">from holding the S&amp;P 500, with a worst fall of {pct(spy.stats.maxdd, 0)}. That is the bar to beat.</p></div>
            <div className="card flat"><div className="hstat-v">{pct(bestDd.stats.maxdd, 0)}</div><p className="small muted">worst fall for {bestDd.name.toLowerCase()}, which still made {pct(bestDd.stats.cagr)} a year.</p></div>
            <div className="card flat"><div className="hstat-v">0<small> of {kept.length}</small></div><p className="small muted">beat the S&amp;P 500&apos;s return from 2017 to 2026. Be wary of anyone who says theirs does.</p></div>
          </div>
        </section>
      </div>

      <div className="wrap">
        <section>
          <h2>The trade-off in one picture</h2>
          <p className="sub">Each dot is a kept strategy. Up is more return, left is a shallower worst crash. Nothing sits clearly above and to the left of the S&amp;P 500 by a wide margin, but several get close to its return with less than half its crash. Hover a dot for its name and click to open its page.</p>
          <div className="card"><RiskMap points={points} /></div>
        </section>

        <section id="strategies">
          {GROUPS.map((g) => (
            <div key={g.key}>
              <div className="group-head"><h2>{g.title}</h2></div>
              <p className="sub">{g.blurb}</p>
              <div className="grid3">
                {g.ids.map((id) => {
                  const s = byId(id)!; const x = explainers[id]; const a = analysis[id];
                  return (
                    <Link key={id} href={`/s/${id}/`} className="card scard">
                      <div className="chips" style={{ margin: 0 }}>
                        <span className="chip blue">{s.family}</span>
                        {s.origin.startsWith("New idea") && <span className="chip green">EdgeCheck original</span>}
                      </div>
                      <div className="name">{s.name}</div>
                      <div className="tag">{x?.tagline}</div>
                      <Spark a={s.curve.map((p) => p[1])} b={s.bench_curve.map((p) => p[1])} />
                      <div className="row">
                        <div className="mini"><div className="k">Return / yr</div><div className="v">{pct(s.stats.cagr)}</div><div className="b">S&amp;P {pct(spy.stats.cagr)}</div></div>
                        <div className="mini"><div className="k">Worst fall</div><div className="v">{pct(s.stats.maxdd, 0)}</div><div className="b">S&amp;P {pct(spy.stats.maxdd, 0)}</div></div>
                        <div className="mini"><div className="k">Sharpe</div><div className="v">{num(s.stats.sharpe)}</div><div className="b">S&amp;P {num(spy.stats.sharpe)}</div></div>
                      </div>
                      {a && <div className="tiny muted">Smoother than the S&amp;P 500 in {pct(a.roll5.beat_sharpe, 0)} of rolling 5-year periods</div>}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        <section>
          <div className="group-head"><h2>Share what you find</h2><Link href="/community/">Community leaderboard →</Link></div>
          <div className="grid3">
            <Link href="/markets/" className="card ccard"><div className="kicker">Follow</div><h3>A page for every market</h3><p className="small muted">Prices, headlines and how the classic rules have done on US and UK stocks, Bitcoin, gold, silver and forex.</p></Link>
            <Link href="/community/" className="card ccard"><div className="kicker">Publish</div><h3>We paper-trade it from day one</h3><p className="small muted">The leaderboard ranks strategies only on what they do after they are posted, with an honesty score for every backtest.</p></Link>
            <Link href="/monthly/" className="card ccard"><div className="kicker">Compare</div><h3>Hyped vs what worked</h3><p className="small muted">Each month, the strategies people push online against the ones that passed our test.</p></Link>
          </div>
        </section>

        <section>
          <div className="group-head"><h2>The viral ones, tested</h2><Link href="/strategies/">All {all.length - 1} strategies →</Link></div>
          <p className="sub">Strategies from Reddit, TikTok and YouTube, run through exactly the same test. None made our list, but the leveraged ones are worth understanding before you try them.</p>
          <div className="vgrid">
            {[...viral].sort((a, b) => b.stats.cagr - a.stats.cagr).map((s) => (
              <Link key={s.id} href={`/s/${s.id}/`} className="card scard vcard">
                <div className="name">{s.name}</div>
                <div className="row">
                  <div className="mini"><div className="k">Return</div><div className="v">{pct(s.stats.cagr)}</div></div>
                  <div className="mini"><div className="k">Worst fall</div><div className="v">{pct(s.stats.maxdd, 0)}</div></div>
                  <div className="mini"><div className="k">Sharpe</div><div className="v">{num(s.stats.sharpe)}</div></div>
                </div>
                <div className="tiny muted">Failed on {failReason(s)}</div>
              </Link>
            ))}
          </div>
        </section>

        <section style={{ marginTop: 48 }}><Signup /></section>

        <section>
          <h2>All kept strategies side by side</h2>
          <p className="sub">The first half ({meta.start.slice(0, 4)}–{meta.split.slice(0, 4)}) includes the 2008 crash, which flatters any rule that steps aside. The second half ({meta.split.slice(0, 4)}–{meta.end.slice(0, 4)}) is the fairer test.</p>
          <div className="card tcard scroll">
            <table>
              <thead><tr><th>Strategy</th><th className="n">Return / yr</th><th className="n">Sharpe</th><th className="n">Worst fall</th><th className="n">2008–17</th><th className="n">2017–26</th><th className="n">Luck-adjusted score</th></tr></thead>
              <tbody>
                {[spy, ...kept].map((s) => (
                  <tr key={s.id} className={s.id === "bh_spy" ? "hl" : ""}>
                    <td><Link href={`/s/${s.id}/`}>{s.name}</Link></td>
                    <td className="n">{pct(s.stats.cagr)}</td><td className="n">{num(s.stats.sharpe)}</td><td className="n">{pct(s.stats.maxdd, 0)}</td>
                    <td className="n">{pct(s.halves[0]?.cagr)}</td><td className="n">{pct(s.halves[1]?.cagr)}</td><td className="n">{pct(s.dsr, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="tiny muted" style={{ marginTop: 10 }}>Luck-adjusted score is the deflated Sharpe ratio: the chance the Sharpe ratio reflects real skill after allowing for the {meta.n_trials} variations we tried. 95% would be convincing; nothing here gets there. <Link href="/method/">How we test</Link>.</p>
        </section>

        <section>
          <h2>What 18 years of testing taught us</h2>
          <div className="grid4">
            <div className="card flat"><h3>Return is hard to beat, crashes are not</h3><p className="muted">Every kept strategy earns its place by shrinking the worst fall, not by beating the market. A rule that loses 20% instead of 51% is one you are far more likely to stick with.</p></div>
            <div className="card flat"><h3>The 2008 head start fades</h3><p className="muted">Most rules looked brilliant in 2008–2017 because they dodged the financial crisis. In 2017–2026, with fast V-shaped crashes, they all trailed simply holding.</p></div>
            <div className="card flat"><h3>Averages beat favourites</h3><p className="muted">The ensemble versions, which average many settings, did a little worse than the best single setting, but they are closer to what you would really get. Picking the best setting after the fact makes any backtest look better than it is.</p></div>
            <div className="card flat"><h3>Popular indicators mostly fail</h3><p className="muted">RSI, MACD, Bollinger bands, stochastics, chart patterns and calendar tricks lost to holding, often to cash. <Link href="/dropped/">See what failed and why</Link>.</p></div>
          </div>
        </section>
      </div>
    </>
  );
}
