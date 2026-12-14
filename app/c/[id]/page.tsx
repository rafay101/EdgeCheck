import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getStrategy } from "@/lib/community";
import { describe, backtest } from "@/lib/bt";
import { toForm } from "@/lib/rules";
import { paperFor, MIN_DAYS } from "@/lib/paperlive";
import { assetInfo } from "@/lib/markets";
import { pct, spct, byId } from "@/lib/data";
import { TimeChart } from "@/components/charts";
import HonestyBadge from "@/components/HonestyBadge";
import StratActions from "@/components/StratActions";
import { isAdmin, currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const s = await getStrategy((await params).id);
  if (!s || s.status !== "live") return { title: "Strategy not found | EdgeCheck", robots: { index: false } };
  return { title: `${s.title} by @${s.handle}: backtest and live paper results | EdgeCheck`, description: `${s.title} on ${assetInfo(s.rule.asset)?.short}: backtest ${pct(s.bt.cagr)} a year vs ${pct(s.bt.bcagr)} holding. Honesty score ${s.honesty.score}/100. Paper-traded daily since ${s.created.slice(0, 10)}.` };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await getStrategy(id);
  if (!s || s.status === "removed" || (s.status === "hidden" && !(await isAdmin()))) notFound();
  if (s.private && (await currentUser())?.id !== s.uid) notFound();
  const a = assetInfo(s.rule.asset)!;
  const p = (await paperFor([s]))[s.id];
  const bt = backtest(s.rule);
  const clone = `/backtest/?r=${Buffer.from(JSON.stringify(toForm(s.rule))).toString("base64").replace(/=+$/, "")}&from=${s.id}`;
  const parent = s.clonedFrom ? (await getStrategy(s.clonedFrom)) ?? null : null;
  const builtin = s.clonedFrom ? byId(s.clonedFrom) : undefined;
  return (
    <div className="wrap">
      <div className="phead narrow">
        <div className="kicker"><Link href="/community/">Community</Link> · {a.short}</div>
        <h1 style={{ marginBottom: 6 }}>{s.title}</h1>
        <p className="small muted">by <Link href={`/u/${s.handle}/`}>@{s.handle}</Link> · published {s.created.slice(0, 10)}
          {parent && <> · cloned from <Link href={`/c/${parent.id}/`}>{parent.title}</Link></>}{builtin && <> · tweaked from <Link href={`/s/${builtin.id}/`}>{builtin.name}</Link></>}</p>
        {s.private && <div className="callout">🔒 <b>Private.</b> Only you can see this strategy. It is still paper-traded every day.</div>}
        {s.status === "hidden" && <div className="callout amber">This strategy is hidden while a moderator reviews reports about it.</div>}
        {s.desc && <p className="lead" style={{ fontSize: 17 }}>{s.desc}</p>}
        <StratActions id={s.id} followers={s.followers.length} cloneHref={clone} />
      </div>

      <section className="grid2" style={{ marginTop: 20 }}>
        <div className="card">
          <div className="kicker">The rule</div>
          <p style={{ margin: 0 }}><b>{s.rule.mode === "while" ? "Hold" : "Buy"} {a.name}</b> {s.rule.mode === "while" ? "while" : "when"} {s.rule.entry.map(describe).join(" and ")}.
            {s.rule.mode === "enter_exit" && <> Sell when {[...s.rule.exit.map(describe), ...(s.rule.hold ? [`${s.rule.hold} trading days have passed`] : [])].join(" or ")}.</>} Otherwise hold cash. Cost {(s.rule.cost * 100).toFixed(2)}% per trade.</p>
          {p && <p className="small" style={{ marginTop: 12 }}>Right now it is <b>{p.inNow ? `holding ${a.short}` : "in cash"}</b> (as of the {p.end} close).</p>}
        </div>
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><div className="kicker" style={{ margin: 0 }}>Honesty score</div><HonestyBadge h={s.honesty} big /></div>
          <ul className="checks">{s.honesty.checks.map((c) => <li key={c.text} className={c.ok ? "ok" : "no"}>{c.text}</li>)}</ul>
          <p className="tiny muted">How far you can trust the backtest, not a forecast. <Link href="/community/rules/#honesty">How it&apos;s scored</Link>.</p>
        </div>
      </section>

      <section style={{ marginTop: 28 }}>
        <h2>Live paper trading since it was posted</h2>
        {!p || p.days < 1 ? <p className="muted">Paper trading starts at the next close. Check back tomorrow.</p> : (
          <>
            <div className="grid4">
              <div className="tile"><div className="k">Since posted</div><div className={`v ${p.ret >= 0 ? "pos" : "neg"}`}>{spct(p.ret)}</div><div className="s">Holding: {spct(p.bhRet)} · <b className={p.ret >= p.bhRet ? "pos" : "neg"}>{p.ret >= p.bhRet ? "beating it" : "behind it"}</b></div></div>
              <div className="tile"><div className="k">Trading days live</div><div className="v">{p.days}</div><div className="s">{p.days < MIN_DAYS ? `Ranked after ${MIN_DAYS}` : "On the leaderboard"}</div></div>
              <div className="tile"><div className="k">Trades since posted</div><div className="v">{p.trades.filter((t) => t.d > p.start).length}</div><div className="s">Now {p.inNow ? "invested" : "in cash"}</div></div>
              <div className="tile"><div className="k">Backtest</div><div className="v">{pct(s.bt.cagr)}</div><div className="s">a year vs {pct(s.bt.bcagr)} holding</div></div>
            </div>
            {p.curve.length > 2 && <div className="card" style={{ marginTop: 16 }}>
              <TimeChart title="Paper result since posted" dates={p.curve.map((c) => c[0])} fmt="money" height={260}
                series={[{ label: "Holding", color: "var(--c2)", values: p.curve.map((c) => c[2]), dash: true }, { label: "Strategy", color: "var(--c1)", values: p.curve.map((c) => c[1]), width: 2.4 }]} />
            </div>}
            {p.trades.length > 0 && <div className="card" style={{ marginTop: 16 }}><h3 style={{ marginTop: 0 }}>Recent signals</h3><div className="scroll"><table><thead><tr><th>Date</th><th>Signal</th><th className="n">Price</th></tr></thead>
              <tbody>{[...p.trades].reverse().slice(0, 12).map((t) => <tr key={t.d + t.side}><td>{t.d}{t.d < p.start ? <span className="tiny muted"> (before posting)</span> : null}</td><td className={t.side === "buy" ? "pos" : "neg"}>{t.side === "buy" ? "Buy" : "Sell"}</td><td className="n">{t.px.toLocaleString("en-GB", { maximumFractionDigits: 2 })}</td></tr>)}</tbody></table></div></div>}
          </>)}
      </section>

      {bt && <section style={{ marginTop: 28 }}>
        <h2>Backtest, {bt.start.slice(0, 4)} to {bt.end.slice(0, 4)}</h2>
        <div className="grid4">
          <div className="tile"><div className="k">Return per year</div><div className="v">{pct(bt.stats.full.cagr)}</div><div className="s">Holding: {pct(bt.stats.bench.cagr)}</div></div>
          <div className="tile"><div className="k">Worst fall</div><div className="v">{pct(bt.stats.full.maxdd, 0)}</div><div className="s">Holding: {pct(bt.stats.bench.maxdd, 0)}</div></div>
          <div className="tile"><div className="k">Sharpe ratio</div><div className="v">{bt.stats.full.sharpe.toFixed(2)}</div><div className="s">Holding: {bt.stats.bench.sharpe.toFixed(2)}</div></div>
          <div className="tile"><div className="k">Trades</div><div className="v">{bt.trades}</div><div className="s">Invested {pct(bt.exposure, 0)} of the time</div></div>
        </div>
        <div className="card" style={{ marginTop: 16 }}>
          <TimeChart title="Growth of 1" dates={bt.weekly.map((w) => w[0])} fmt="money" log height={300} band={bt.band} bandLabel="Invested"
            series={[{ label: "Holding", color: "var(--c2)", values: bt.weekly.map((w) => w[2]), dash: true }, { label: "Strategy", color: "var(--c1)", values: bt.weekly.map((w) => w[1]), width: 2.4 }]} />
        </div>
        <p className="tiny muted" style={{ marginTop: 10 }}>Paper results are simulated from daily closing prices and are not real trades. Past results do not predict future ones. Nothing here is financial advice. Posted by a community member, not by EdgeCheck.</p>
      </section>}
    </div>
  );
}
