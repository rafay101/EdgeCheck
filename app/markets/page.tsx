import Link from "next/link";
import { MARKETS } from "@/lib/markets";
import { latestPrices } from "@/lib/paperlive";
import { snapshot } from "@/lib/marketstats";
import { spct } from "@/lib/data";
import Spark from "@/components/Spark";
import Signup from "@/components/Signup";

export const revalidate = 3600;
export const metadata = { title: "Markets today: US, UK, crypto, gold and forex | EdgeCheck", description: "Trend, headlines and tested strategies for US stocks, UK stocks, crypto, gold and forex." };

export default async function Page() {
  const P = await latestPrices();
  return (
    <div className="wrap">
      <div className="phead narrow"><div className="kicker">Markets</div><h1>Markets today</h1>
        <p className="lead">Where each market&apos;s trend stands, the day&apos;s headlines, and the strategies worth testing on it. Pick a market for its weekly email.</p></div>
      <div className="grid3" style={{ marginTop: 12 }}>{MARKETS.map((mk) => { const s = P ? snapshot(P, mk.lead) : null; return (
        <Link key={mk.key} href={`/markets/${mk.key}/`} className="card ccard">
          <div style={{ display: "flex", justifyContent: "space-between" }}><h3 style={{ margin: 0 }}>{mk.name}</h3>{s && <span className={`badge ${s.above200 ? "good" : "bad"}`}>{s.above200 ? "Uptrend" : "Downtrend"}</span>}</div>
          {s && <><Spark a={s.yr.map((r) => r[1])} b={s.yr.map(() => 1)} /><div className="small"><span className={s.d1 >= 0 ? "pos" : "neg"}>{spct(s.d1, 2)}</span> today · <span className={s.y1 >= 0 ? "pos" : "neg"}>{spct(s.y1)}</span> over 1 year</div></>}
          <div className="tiny muted" style={{ marginTop: 4 }}>{mk.blurb}</div>
        </Link>); })}</div>
      <section style={{ marginTop: 40 }}><Signup /></section>
    </div>
  );
}
