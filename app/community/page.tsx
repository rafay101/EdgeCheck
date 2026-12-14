import Link from "next/link";
import { allStrategies } from "@/lib/community";
import { paperFor, MIN_DAYS } from "@/lib/paperlive";
import { assetInfo, MARKETS } from "@/lib/markets";
import { pct, spct } from "@/lib/data";
import HonestyBadge from "@/components/HonestyBadge";
import Signup from "@/components/Signup";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Community strategy leaderboard, ranked on live paper trading | EdgeCheck",
  description: "Traders publish their rules and we paper-trade them every day from the moment they are posted. Ranked only on results after publishing, with an honesty score for every backtest.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ m?: string; sort?: string }> }) {
  const { m, sort } = await searchParams;
  const list = (await allStrategies()).filter((s) => !m || assetInfo(s.rule.asset)?.market === m);
  const P = await paperFor(list);
  const rows = list.map((s) => ({ s, p: P[s.id] }));
  const ranked = rows.filter((r) => r.p && r.p.days >= MIN_DAYS).sort((a, b) => (sort === "honesty" ? b.s.honesty.score - a.s.honesty.score : (b.p!.ret - b.p!.bhRet) - (a.p!.ret - a.p!.bhRet)));
  const fresh = rows.filter((r) => !r.p || r.p.days < MIN_DAYS);
  const q = (k: string, v?: string) => { const u = new URLSearchParams(); if (k === "m" ? v : m) u.set("m", (k === "m" ? v : m)!); if (k === "sort" ? v : sort) u.set("sort", (k === "sort" ? v : sort)!); const s = u.toString(); return s ? `?${s}` : "?"; };
  return (
    <div className="wrap">
      <div className="phead narrow">
        <div className="kicker">Community</div>
        <h1>Strategies on trial</h1>
        <p className="lead">Anyone can publish a rule. From that moment we paper-trade it every day on real prices. The leaderboard ranks strategies only on what they did <b>after</b> they were posted, so a beautiful backtest earns nothing on its own.</p>
        <p><Link className="runbtn" href="/backtest/">Build and publish a strategy</Link> <Link href="/community/rules/" className="small" style={{ marginLeft: 12 }}>Community rules</Link></p>
      </div>
      <div className="filters">
        <Link className={`chipbtn ${!m ? "on" : ""}`} href={q("m", "")}>All markets</Link>
        {MARKETS.map((x) => <Link key={x.key} className={`chipbtn ${m === x.key ? "on" : ""}`} href={q("m", x.key)}>{x.name}</Link>)}
        <span className="spacer" />
        <span className="tiny muted">Rank by</span>
        <Link className={`chipbtn ${sort !== "honesty" ? "on" : ""}`} href={q("sort", "")}>Live result</Link>
        <Link className={`chipbtn ${sort === "honesty" ? "on" : ""}`} href={q("sort", "honesty")}>Honesty score</Link>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <h2 style={{ margin: "4px 0 10px", fontSize: 20 }}>Leaderboard <span className="tiny muted">(live for {MIN_DAYS}+ trading days)</span></h2>
        {ranked.length === 0 ? <p className="muted small">No strategy has been live for {MIN_DAYS} trading days yet. The first results appear about four weeks after the first strategies are published.</p> : (
          <div className="scroll"><table>
            <thead><tr><th>#</th><th>Strategy</th><th>Market</th><th className="n">Live since</th><th className="n">Since posted</th><th className="n">Holding</th><th>Honesty</th><th className="n">Followers</th></tr></thead>
            <tbody>{ranked.map(({ s, p }, i) => (
              <tr key={s.id}><td>{i + 1}</td><td><Link href={`/c/${s.id}/`}><b>{s.title}</b></Link><div className="tiny muted">by <Link href={`/u/${s.handle}/`}>@{s.handle}</Link></div></td>
                <td className="small">{assetInfo(s.rule.asset)?.short}</td><td className="n small">{p!.start}</td>
                <td className={`n ${p!.ret >= p!.bhRet ? "pos" : "neg"}`}><b>{spct(p!.ret)}</b></td><td className="n muted">{spct(p!.bhRet)}</td>
                <td><HonestyBadge h={s.honesty} /></td><td className="n">{s.followers.length}</td></tr>))}
            </tbody>
          </table></div>)}
      </section>

      <section style={{ marginTop: 28 }}>
        <h2 style={{ fontSize: 20 }}>New on trial</h2>
        {fresh.length === 0 ? <p className="muted small">Nothing new yet. <Link href="/backtest/">Be the first to publish one.</Link></p> : (
          <div className="grid3">{fresh.map(({ s, p }) => (
            <Link key={s.id} href={`/c/${s.id}/`} className="card ccard">
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><span className="tiny muted">{assetInfo(s.rule.asset)?.short} · @{s.handle}</span><HonestyBadge h={s.honesty} /></div>
              <h3>{s.title}</h3>
              <div className="small muted">Backtest {pct(s.bt.cagr)}/yr vs {pct(s.bt.bcagr)} holding · worst fall {pct(s.bt.maxdd, 0)}</div>
              <div className="small" style={{ marginTop: 6 }}>{p ? <>Live {p.days} day{p.days === 1 ? "" : "s"}: <b className={p.ret >= 0 ? "pos" : "neg"}>{spct(p.ret)}</b> <span className="muted">vs {spct(p.bhRet)}</span></> : "Starting tomorrow"}</div>
            </Link>))}</div>)}
      </section>
      <section style={{ marginTop: 48 }}><Signup /></section>
    </div>
  );
}
