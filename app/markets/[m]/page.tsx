import Link from "next/link";
import { notFound } from "next/navigation";
import { MARKETS, marketOf, ASSET_LIST } from "@/lib/markets";
import { latestPrices } from "@/lib/paperlive";
import { snapshot } from "@/lib/marketstats";
import { headlines, ago } from "@/lib/news";
import { allStrategies } from "@/lib/community";
import { kept, spct, pct } from "@/lib/data";
import { TimeChart } from "@/components/charts";
import Signup from "@/components/Signup";
import HonestyBadge from "@/components/HonestyBadge";

export const revalidate = 3600;
export function generateStaticParams() { return MARKETS.map((m) => ({ m: m.key })); }
export async function generateMetadata({ params }: { params: Promise<{ m: string }> }) {
  const mk = marketOf((await params).m);
  return mk ? { title: `${mk.name} today: news, trend and strategies that work | EdgeCheck`, description: `Today's ${mk.name.toLowerCase()} headlines, whether the market is in an uptrend, and which trading strategies held up in honest backtests.` } : {};
}

const enc = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64").replace(/=+$/, "");
const IDEAS = (sym: string): [string, object][] => [
  ["Hold above the 200-day average", { asset: sym, mode: "while", entry: [{ k: "price_ma", n: 200, ma: "sma", op: ">" }], exit: [], hold: 0, cost: 0.1 }],
  ["Golden cross (50/200)", { asset: sym, mode: "while", entry: [{ k: "ma_cross", fast: 50, slow: 200, ma: "sma", op: ">" }], exit: [], hold: 0, cost: 0.1 }],
  ["6-month momentum", { asset: sym, mode: "while", entry: [{ k: "ret", n: 126, op: ">", v: 0 }], exit: [], hold: 0, cost: 0.1 }],
  ["RSI(2) dip in an uptrend", { asset: sym, mode: "enter_exit", entry: [{ k: "rsi", n: 2, op: "<", v: 10 }, { k: "price_ma", n: 200, ma: "sma", op: ">" }], exit: [{ k: "price_ma", n: 5, ma: "sma", op: ">" }], hold: 0, cost: 0.1 }],
];

export default async function Page({ params }: { params: Promise<{ m: string }> }) {
  const { m } = await params;
  const mk = marketOf(m); if (!mk) notFound();
  const syms = ASSET_LIST.filter((a) => a.market === mk.key);
  const [P, news, comm] = await Promise.all([latestPrices(), headlines(mk.feeds, 12), allStrategies().catch(() => [])]);
  const snaps = syms.map((a) => ({ a, s: P ? snapshot(P, a.sym) : null }));
  const lead = snaps[0];
  const mine = comm.filter((s) => syms.some((a) => a.sym === s.rule.asset)).slice(0, 6);
  const fmt = (v: number) => v.toLocaleString("en-GB", { maximumFractionDigits: v < 10 ? 4 : 2 });
  return (
    <div className="wrap">
      <div className="phead narrow">
        <div className="kicker"><Link href="/markets/">Markets</Link></div>
        <h1>{mk.name} today</h1>
        <p className="lead">{mk.blurb} The trend, today&apos;s headlines, and the strategies worth knowing for this market.</p>
        <div className="filters">{MARKETS.map((x) => <Link key={x.key} href={`/markets/${x.key}/`} className={`chipbtn ${x.key === mk.key ? "on" : ""}`}>{x.name}</Link>)}</div>
      </div>

      {lead.s && <section style={{ marginTop: 18 }}>
        <div className="grid4">
          {snaps.slice(0, 3).map(({ a, s }) => s && <Link key={a.sym} href={`/a/${a.slug}/`} className="tile ccard"><div className="k">{a.short}</div><div className="v">{fmt(s.last)}</div>
            <div className="s"><span className={s.d1 >= 0 ? "pos" : "neg"}>{spct(s.d1, 2)}</span> today · <span className={s.y1 >= 0 ? "pos" : "neg"}>{spct(s.y1)}</span> 1 yr</div></Link>)}
          <div className="tile"><div className="k">Trend ({lead.a.short})</div><div className={`v ${lead.s.above200 ? "pos" : "neg"}`} style={{ fontSize: 24 }}>{lead.s.above200 ? "Uptrend" : "Downtrend"}</div>
            <div className="s">{lead.s.above200 ? "Above" : "Below"} its 200-day average · {pct(lead.s.offHigh)} from its 1-year high · RSI {lead.s.rsi.toFixed(0)}</div></div>
        </div>
        <div className="card scroll" style={{ padding: 0, marginTop: 16 }}><table>
          <thead><tr><th>{mk.key === "forex" ? "Pair" : "Market"}</th><th className="n">Last</th><th className="n">Today</th><th className="n">1 week</th><th className="n">1 month</th><th className="n">1 year</th><th>Trend</th><th className="n">RSI</th><th></th></tr></thead>
          <tbody>{snaps.map(({ a, s }) => s && <tr key={a.sym}><td><Link href={`/a/${a.slug}/`}><b>{a.short}</b></Link><div className="tiny muted">{a.name}</div></td><td className="n">{fmt(s.last)}</td>
            {[s.d1, s.w1, s.m1, s.y1].map((v, i) => <td key={i} className={`n ${v >= 0 ? "pos" : "neg"}`}>{spct(v, i === 0 ? 2 : 1)}</td>)}
            <td><span className={`badge ${s.above200 ? "good" : "bad"}`}>{s.above200 ? "Up" : "Down"}</span></td><td className="n">{s.rsi.toFixed(0)}</td><td><Link className="chipbtn" href={`/a/${a.slug}/`}>In depth</Link></td></tr>)}</tbody>
        </table></div>
        <div className="card" style={{ marginTop: 16 }}>
          <TimeChart title={`${lead.a.short}, last 12 months`} dates={lead.s.yr.map((r) => r[0])} fmt="pct" height={240} refLine={0}
            series={snaps.filter((x) => x.s).slice(0, 4).map(({ a, s }, i) => ({ label: a.short, color: `var(--c${i + 1})`, values: s!.yr.map((r) => r[1] - 1), width: i ? 1.6 : 2.4 }))} />
          <p className="tiny muted" style={{ margin: "8px 0 0" }}>Change over the last 12 months, to the {lead.s.date} close. Trend signals describe the past, not the future.</p>
        </div>
      </section>}

      <section className="grid2" style={{ marginTop: 28, alignItems: "start" }}>
        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: 20 }}>Today&apos;s headlines</h2>
          {news.length === 0 ? <p className="muted small">Headlines are temporarily unavailable.</p> : <ul className="news">{news.map((h) => <li key={h.link}><a href={h.link} target="_blank" rel="noopener nofollow">{h.title}</a><div className="tiny muted">{h.source} · {ago(h.at)}</div></li>)}</ul>}
          <p className="tiny muted">Headlines link to the original publishers. Refreshed every few hours.</p>
        </div>
        <div>
          <div className="card">
            <h2 style={{ marginTop: 0, fontSize: 20 }}>Test a strategy on {mk.name.toLowerCase()}</h2>
            <ul className="ideas">{IDEAS(mk.lead).map(([n, r]) => <li key={n}><a href={`/backtest/?r=${enc(r)}`}>{n} →</a></li>)}</ul>
            {mk.key === "us" && <><h3>Strategies that passed our tests</h3><ul className="ideas">{kept.slice(0, 6).map((s) => <li key={s.id}><Link href={`/s/${s.id}/`}>{s.name}</Link> <span className="tiny muted">{pct(s.stats.cagr)}/yr, worst fall {pct(s.stats.maxdd, 0)}</span></li>)}</ul></>}
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <h2 style={{ marginTop: 0, fontSize: 20 }}>Community strategies</h2>
            {mine.length === 0 ? <p className="small muted">None yet for this market. <Link href="/backtest/">Publish the first one.</Link></p> :
              <ul className="ideas">{mine.map((s) => <li key={s.id}><Link href={`/c/${s.id}/`}>{s.title}</Link> <HonestyBadge h={s.honesty} /></li>)}</ul>}
          </div>
        </div>
      </section>
      <section style={{ marginTop: 40 }}><Signup market={mk.key} /></section>
    </div>
  );
}
