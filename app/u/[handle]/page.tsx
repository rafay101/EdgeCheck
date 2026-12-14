import Link from "next/link";
import { notFound } from "next/navigation";
import { userByHandle, currentUser } from "@/lib/auth";
import { allStrategies } from "@/lib/community";
import { paperFor } from "@/lib/paperlive";
import { assetInfo } from "@/lib/markets";
import { pct, spct } from "@/lib/data";
import HonestyBadge from "@/components/HonestyBadge";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return { title: `@${handle} on EdgeCheck: published strategies and live results` };
}

export default async function Page({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const u = await userByHandle(handle);
  if (!u || u.banned) notFound();
  const me = await currentUser();
  const all = await allStrategies(false, me?.id);
  const mine = all.filter((s) => s.uid === u.id);
  const following = all.filter((s) => u.follows.includes(s.id) && s.uid !== u.id);
  const P = await paperFor(mine);
  const live = mine.map((s) => P[s.id]).filter((p) => p && p.days > 0);
  const avgEx = live.length ? live.reduce((a, p) => a + (p!.ret - p!.bhRet), 0) / live.length : null;
  return (
    <div className="wrap">
      <div className="phead narrow">
        <div className="avatar">{u.name.slice(0, 1).toUpperCase()}</div>
        <h1 style={{ margin: "8px 0 0" }}>{u.name}</h1>
        <p className="muted" style={{ marginTop: 2 }}>@{u.handle} · joined {u.created.slice(0, 7)}</p>
        {u.bio && <p>{u.bio}</p>}
        {me?.id === u.id && <p><Link className="chipbtn" href="/settings/">Edit profile</Link> <Link className="chipbtn" href="/backtest/">Publish a strategy</Link></p>}
      </div>
      <div className="grid4" style={{ marginTop: 12 }}>
        <div className="tile"><div className="k">Strategies published</div><div className="v">{mine.length}</div></div>
        <div className="tile"><div className="k">Average live result vs holding</div><div className={`v ${avgEx != null && avgEx >= 0 ? "pos" : avgEx != null ? "neg" : ""}`}>{avgEx == null ? "–" : spct(avgEx)}</div></div>
        <div className="tile"><div className="k">Robust strategies</div><div className="v">{mine.filter((s) => s.honesty.label === "Robust").length}</div></div>
        <div className="tile"><div className="k">Followers across strategies</div><div className="v">{mine.reduce((a, s) => a + s.followers.filter((f) => f !== u.id).length, 0)}</div></div>
      </div>
      <section style={{ marginTop: 28 }}>
        <h2>Published</h2>
        {mine.length === 0 ? <p className="muted">No strategies yet.</p> : <div className="grid3">{mine.map((s) => { const p = P[s.id]; return (
          <Link key={s.id} href={`/c/${s.id}/`} className="card ccard">
            <div style={{ display: "flex", justifyContent: "space-between" }}><span className="tiny muted">{assetInfo(s.rule.asset)?.short} · {s.created.slice(0, 10)}</span><HonestyBadge h={s.honesty} /></div>
            <h3>{s.private ? "🔒 " : ""}{s.title}</h3>
            <div className="small muted">Backtest {pct(s.bt.cagr)}/yr vs {pct(s.bt.bcagr)}</div>
            <div className="small">{p && p.days > 0 ? <>Live: <b className={p.ret >= 0 ? "pos" : "neg"}>{spct(p.ret)}</b> vs {spct(p.bhRet)}</> : "Live results from the next close"}</div>
          </Link>); })}</div>}
      </section>
      {following.length > 0 && <section style={{ marginTop: 28 }}><h2>Following</h2><ul>{following.map((s) => <li key={s.id}><Link href={`/c/${s.id}/`}>{s.title}</Link> <span className="small muted">by @{s.handle}</span></li>)}</ul></section>}
    </div>
  );
}
