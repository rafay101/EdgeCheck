import Link from "next/link";
import { notFound } from "next/navigation";
import { ASSET_LIST, assetBySlug, marketOf } from "@/lib/markets";
import { prices } from "@/lib/bt";
import { assetStats, classicsFor } from "@/lib/assetstats";
import { latestPrices } from "@/lib/paperlive";
import { snapshot } from "@/lib/marketstats";
import { headlines, ago } from "@/lib/news";
import { pct, spct, num, SITE } from "@/lib/data";
import { TimeChart, AnnualBars } from "@/components/charts";
import MonthBars from "@/components/MonthBars";
import Signup from "@/components/Signup";

export const revalidate = 21600;
export function generateStaticParams() { return ASSET_LIST.map((a) => ({ slug: a.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const a = assetBySlug((await params).slug); if (!a) return {};
  return { title: `${a.short}: trend, history, seasonality and strategies that worked | EdgeCheck`, description: `${a.name} in depth: returns, worst falls, best and worst months, and seven classic trading rules backtested on it with costs.`, alternates: { canonical: `${SITE}/a/${a.slug}/` } };
}
const enc = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64").replace(/=+$/, "");
const M = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const a = assetBySlug((await params).slug); if (!a) notFound();
  const P = prices(); if (!P) notFound();
  const st = assetStats(P, a.sym); if (!st) notFound();
  const spy = assetStats(P, "SPY")!;
  const spyY = new Map(spy.annual.map((r) => [r[0], r[1]]));
  const mk = a.market === "global" ? null : marketOf(a.market);
  const [L, news] = await Promise.all([latestPrices(), mk ? headlines(mk.feeds, 6) : Promise.resolve([])]);
  const live = L ? snapshot(L, a.sym) : null;
  const now = live?.last ?? st.last, asOf = live?.date ?? st.date;
  const cls = classicsFor(a.sym, P);
  const passed = cls.filter((c) => c.res?.pass);
  const best = [...st.seasonal.map((s, i) => ({ ...s, i }))].sort((p, q) => q.avg - p.avg);
  const fx = a.market === "forex", fut = a.sym.endsWith("=F");
  const fmt = (v: number) => v.toLocaleString("en-GB", { maximumFractionDigits: v < 10 ? 4 : 2 });
  const sib = ASSET_LIST.filter((x) => x.market === a.market && x.sym !== a.sym);
  return (
    <div className="wrap">
      <div className="phead narrow">
        <div className="kicker"><Link href="/markets/">Markets</Link>{mk && <> · <Link href={`/markets/${mk.key}/`}>{mk.name}</Link></>}</div>
        <h1 style={{ marginBottom: 4 }}>{a.name}</h1>
        <p className="price-line"><span className="big">{fmt(now)}</span> {live && <span className={live.d1 >= 0 ? "pos" : "neg"}>{spct(live.d1, 2)} today</span>} <span className={`badge ${st.above200 ? "good" : "bad"}`}>{st.above200 ? "Uptrend" : "Downtrend"}</span> <span className="tiny muted">at the {asOf} close</span></p>
        <p className="lead" style={{ fontSize: 17 }}>Since {st.first.slice(0, 4)}, {a.short} has {fx ? "moved" : "returned"} <b>{spct(st.cagrAll)} a year</b>, with a worst fall of <b>{pct(st.maxdd, 0)}</b> ({st.worstPeak.slice(0, 7)} to {st.worstTrough.slice(0, 7)}). {passed.length ? <>{passed.length} of the {cls.length} classic rules below passed our keep test on it.</> : <>None of the {cls.length} classic rules below passed our keep test on it, so simply holding was hard to beat.</>}</p>
        {sib.length > 0 && <div className="filters">{sib.map((x) => <Link key={x.sym} href={`/a/${x.slug}/`} className="chipbtn">{x.short}</Link>)}</div>}
      </div>

      <section className="grid4" style={{ marginTop: 20 }}>
        {([["1 week", live?.w1 ?? st.w1], ["1 month", live?.m1 ?? st.m1], ["Year to date", st.ytd], ["1 year", live?.y1 ?? st.y1]] as [string, number | null][]).map(([k, v]) => <div key={k} className="tile"><div className="k">{k}</div><div className={`v ${v != null && v >= 0 ? "pos" : "neg"}`}>{spct(v)}</div></div>)}
        <div className="tile"><div className="k">5 years, per year</div><div className="v">{spct(st.cagr5)}</div><div className="s">Since {st.first.slice(0, 4)}: {spct(st.cagrAll)}/yr</div></div>
        <div className="tile"><div className="k">Volatility (1 year)</div><div className="v">{pct(st.vol1y, 0)}</div><div className="s">Long-run: {pct(st.volAll, 0)}</div></div>
        <div className="tile"><div className="k">From its all-time high</div><div className="v">{pct(st.fromAth)}</div><div className="s">52-week range {fmt(st.lo52)} to {fmt(st.hi52)}</div></div>
        <div className="tile"><div className="k">Moves with the S&amp;P 500</div><div className="v">{st.corr == null ? "–" : num(st.corr)}</div><div className="s">{st.corr == null ? "This is the S&P 500" : st.corr > 0.7 ? "Strongly together" : st.corr > 0.3 ? "Partly together" : st.corr > -0.3 ? "Mostly independent" : "Tends to move opposite"} (3 years of daily moves)</div></div>
      </section>

      <section className="card" style={{ marginTop: 18 }}>
        <div className="legend"><span><i className="ln" style={{ borderColor: "var(--c1)" }} />{a.short}</span><span><i className="ln dash" style={{ borderColor: "var(--c2)" }} />200-day average</span></div>
        <TimeChart title={`${a.short} price history`} dates={st.chart.map((c) => c[0])} fmt="num" log={!fx} height={340}
          series={[{ label: "200-day", color: "var(--c2)", values: st.chart.map((c) => c[2]), dash: true, width: 1.5 }, { label: a.short, color: "var(--c1)", values: st.chart.map((c) => c[1]), width: 2 }]} />
        <p className="tiny muted" style={{ margin: "8px 0 0" }}>{fx ? "Exchange rate, no interest included." : fut ? "Front-month futures price. It jumps when contracts roll, so long backtests on the fund are more reliable." : "Price including dividends where the fund pays them."} {a.sym === "ISF.L" ? "In pence." : ""}</p>
      </section>

      <section className="grid2" style={{ marginTop: 18, alignItems: "start" }}>
        <div className="card">
          <h2 className="h3">Trend check</h2>
          <ul className="checks">
            <li className={st.above200 ? "ok" : "no"}>{st.above200 ? "Above" : "Below"} its 200-day average ({fmt(st.ma200)})</li>
            <li className={st.above50 ? "ok" : "no"}>{st.above50 ? "Above" : "Below"} its 50-day average ({fmt(st.ma50)})</li>
            <li className={st.lastCross?.kind === "golden" ? "ok" : "no"}>{st.lastCross ? <>Last cross: <b>{st.lastCross.kind === "golden" ? "golden cross" : "death cross"}</b> on {st.lastCross.d}</> : "No 50/200 cross in the data"}</li>
            <li className={st.rsi < 30 ? "no" : "ok"}>14-day RSI {st.rsi.toFixed(0)}: {st.rsi > 70 ? "stretched after a run-up" : st.rsi < 30 ? "sold off hard recently" : "neither stretched nor oversold"}</li>
          </ul>
          <p className="tiny muted">These describe what has happened. On their own they have not reliably predicted what happens next.</p>
        </div>
        <div className="card">
          <h2 className="h3">Extremes</h2>
          <table className="kv"><tbody>
            <tr><td>Worst fall</td><td className="n neg">{pct(st.maxdd)}</td><td className="tiny muted">{st.worstPeak} to {st.worstTrough}</td></tr>
            <tr><td>Best day</td><td className="n pos">{spct(st.best.r)}</td><td className="tiny muted">{st.best.d}</td></tr>
            <tr><td>Worst day</td><td className="n neg">{spct(st.worst.r)}</td><td className="tiny muted">{st.worst.d}</td></tr>
            <tr><td>Up years</td><td className="n">{st.upYears} of {st.annual.length}</td><td className="tiny muted">full calendar years</td></tr>
          </tbody></table>
        </div>
      </section>

      <section style={{ marginTop: 28 }}>
        <h2>Seven classic rules, tested on {a.short}</h2>
        <p className="muted">Each rule backtested with a 0.1% cost per trade and cash earning Treasury-bill interest when out, then checked against our keep test: better return for the risk than holding, a worst fall at least a third smaller, and working in both halves of the history.</p>
        <div className="card scroll" style={{ padding: 0 }}><table>
          <thead><tr><th>Rule</th><th className="n">Per year</th><th className="n">Sharpe</th><th className="n">Worst fall</th><th className="n">Trades</th><th>Verdict</th><th></th></tr></thead>
          <tbody>
            <tr className="avg"><td>Just holding {a.short}</td><td className="n">{cls[0].res ? pct(cls[0].res.bcagr) : "–"}</td><td className="n">{cls[0].res ? num(cls[0].res.bsharpe) : "–"}</td><td className="n">{cls[0].res ? pct(cls[0].res.bmaxdd, 0) : "–"}</td><td className="n">0</td><td className="muted small">Benchmark</td><td></td></tr>
            {cls.map((c) => <tr key={c.key}><td><b>{c.name}</b><div className="tiny muted">{c.why}</div></td>
              {c.res ? <><td className="n">{pct(c.res.cagr)}</td><td className="n">{num(c.res.sharpe)}</td><td className="n">{pct(c.res.maxdd, 0)}</td><td className="n">{c.res.trades}</td>
                <td>{c.res.pass ? <span className="badge good">Passes</span> : c.res.beatBoth ? <span className="badge warn">Smoother, not enough</span> : <span className="badge bad">Fails</span>}</td></> : <td colSpan={5} className="muted">Not enough history</td>}
              <td><a className="chipbtn" href={`/backtest/?r=${enc({ ...c.form, cost: 0.1 })}`}>Tweak</a></td></tr>)}
          </tbody></table></div>
        <p className="tiny muted">Tested from {cls[0].res?.start ?? st.first} to {st.date}. Seven rules tried on one market: expect one to look good by luck now and then.</p>
      </section>

      <section style={{ marginTop: 28, display: "grid", gap: 18 }}>
        <div className="card">
          <h2 className="h3">Seasonality: average month</h2>
          <MonthBars rows={st.seasonal} />
          <p className="small" style={{ marginBottom: 0 }}>Strongest month on average: <b>{M[best[0].i]}</b> ({spct(best[0].avg)}). Weakest: <b>{M[best[11].i]}</b> ({spct(best[11].avg)}). With only {best[0].n} years per month, most of this is noise.</p>
        </div>
        <div className="card">
          <h2 className="h3">Year by year{a.sym !== "SPY" ? " against the S&P 500" : ""}</h2>
          <AnnualBars rows={st.annual.map(([y, r]) => [y, r, spyY.get(y) ?? 0])} aLabel={a.short} bLabel="S&P 500" />
        </div>
      </section>

      {news.length > 0 && <section className="card" style={{ marginTop: 28 }}>
        <h2 className="h3">Latest {mk!.name.toLowerCase()} headlines</h2>
        <ul className="news">{news.map((h) => <li key={h.link}><a href={h.link} target="_blank" rel="noopener nofollow">{h.title}</a><div className="tiny muted">{h.source} · {ago(h.at)}</div></li>)}</ul>
      </section>}
      <section style={{ marginTop: 40 }}><Signup market={mk?.key} /></section>
    </div>
  );
}
