/** Runs after the US close on weekdays: records new paper trades, emails followers, and on Mondays sends the weekly market notes. */
import { allStrategies, saveStrategy } from "@/lib/community";
import { paper } from "@/lib/bt";
import { latestPrices } from "@/lib/paperlive";
import { getUser } from "@/lib/auth";
import { readAll } from "@/lib/store";
import { sendMail, mailReady, unsubLink } from "@/lib/mail";
import { MARKETS, assetInfo, ASSET_LIST } from "@/lib/markets";
import { snapshot } from "@/lib/marketstats";
import { headlines } from "@/lib/news";
import { SITE } from "@/lib/data";
import { createHash } from "node:crypto";

export const maxDuration = 300;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const sp = (x: number) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1)}%`;

export async function GET(req: Request) {
  const sec = process.env.CRON_SECRET;
  if (sec && req.headers.get("authorization") !== `Bearer ${sec}`) return new Response("unauthorised", { status: 401 });
  const P = await latestPrices(); if (!P) return Response.json({ ok: false, error: "no prices" }, { status: 503 });
  const list = (await allStrategies(true)).filter((s) => s.status === "live");
  const traded: { title: string; id: string; side: string; asset: string }[] = [];
  let mails = 0;
  for (const s of list) {
    const p = paper(s.rule, s.created, P); if (!p || p.days < 1) continue;
    if (p.changedToday && s.lastSignal !== p.end) {
      const side = p.inNow ? "bought" : "sold"; const a = assetInfo(s.rule.asset)?.short ?? s.rule.asset;
      traded.push({ title: s.title, id: s.id, side, asset: a });
      if (mailReady()) for (const uid of s.followers) {
        const u = await getUser(uid); if (!u?.email) continue;
        const ok = await sendMail(u.email, `${s.title} just ${side} ${a}`, `<h2>${esc(s.title)} just ${side} ${esc(a)}</h2><p>At the ${p.end} close, the rule ${side === "bought" ? "switched into" : "moved out of"} ${esc(a)}. Since it was posted on ${s.created.slice(0, 10)} it has made <b>${sp(p.ret)}</b> on paper, against ${sp(p.bhRet)} for holding.</p><p><a href="${SITE}/c/${s.id}/">See the strategy</a></p><p style="color:#777;font-size:13px">This is a paper-trading alert from a community strategy, not a recommendation to trade.</p>`, unsubLink("u:" + u.id));
        if (ok) mails++;
      }
    }
    s.lastSignal = p.changedToday ? p.end : s.lastSignal; s.lastPos = p.inNow ? 1 : 0;
    await saveStrategy(s);
  }
  // Weekly market notes, Mondays only.
  let weekly = 0;
  const force = new URL(req.url).searchParams.get("weekly") === "1" && sec;
  if (mailReady() && (new Date().getUTCDay() === 1 || force)) {
    const subs = await readAll<{ email: string; markets?: string[] }>("signups/");
    const notes: Record<string, string> = {};
    for (const mk of MARKETS) {
      const s = snapshot(P, mk.lead); const news = await headlines(mk.feeds, 5);
      const syms = ASSET_LIST.filter((a) => a.market === mk.key).map((a) => a.sym);
      const tr = traded.filter((t) => list.find((x) => x.id === t.id && syms.includes(x.rule.asset)));
      notes[mk.key] = `<h2>${mk.name} this week</h2>${s ? `<p>${esc(assetInfo(mk.lead)!.short)} closed at ${s.last.toLocaleString("en-GB", { maximumFractionDigits: 4 })} on ${s.date}: <b>${sp(s.w1)}</b> on the week, ${sp(s.y1)} over a year. It is ${s.above200 ? "above" : "below"} its 200-day average (${s.above200 ? "uptrend" : "downtrend"}), ${(s.offHigh * 100).toFixed(1)}% from its 1-year high.</p>` : ""}${news.length ? `<h3>Headlines</h3><ul>${news.map((h) => `<li><a href="${h.link}">${esc(h.title)}</a> <span style="color:#777">(${esc(h.source)})</span></li>`).join("")}</ul>` : ""}${tr.length ? `<h3>Community strategies that traded</h3><ul>${tr.map((t) => `<li><a href="${SITE}/c/${t.id}/">${esc(t.title)}</a> ${t.side} ${esc(t.asset)}</li>`).join("")}</ul>` : ""}<p><a href="${SITE}/markets/${mk.key}/">More on ${mk.name.toLowerCase()}</a></p>`;
    }
    for (const sub of subs) {
      const ms = (sub.markets ?? []).filter((m) => notes[m]); if (!ms.length) continue;
      const id = createHash("sha256").update(sub.email).digest("hex").slice(0, 24);
      if (await sendMail(sub.email, `Your markets this week: ${ms.map((m) => MARKETS.find((x) => x.key === m)!.name).join(", ")}`, ms.map((m) => notes[m]).join("<hr>"), unsubLink(id))) weekly++;
    }
  }
  return Response.json({ ok: true, strategies: list.length, traded: traded.length, alertEmails: mails, weeklyEmails: weekly, mailReady: mailReady() });
}
