import { currentUser, saveUser } from "@/lib/auth";
import { backtest } from "@/lib/bt";
import { parseRule } from "@/lib/rules";
import { newId, saveStrategy, moderate, cleanText, honesty, summarise, getStrategy, type CStrategy } from "@/lib/community";

const PER_DAY = 5;

export async function POST(req: Request) {
  const u = await currentUser(); if (!u) return Response.json({ error: "Please log in to publish." }, { status: 401 });
  const b = await req.json().catch(() => null); if (!b) return Response.json({ error: "Bad request." }, { status: 400 });
  const title = cleanText(b.title, 70), desc = cleanText(b.desc, 600);
  if (title.length < 4) return Response.json({ error: "Give it a name of at least 4 characters." }, { status: 400 });
  const bad = b.private === true ? null : moderate(title + " " + desc); if (bad) return Response.json({ error: bad }, { status: 400 });
  const rule = parseRule(b.rule ?? {}); if (typeof rule === "string") return Response.json({ error: rule }, { status: 400 });
  const today = new Date().toISOString().slice(0, 10);
  const pt = u.postsToday?.d === today ? u.postsToday.n : 0;
  if (pt >= PER_DAY) return Response.json({ error: `You can publish up to ${PER_DAY} strategies a day.` }, { status: 429 });
  const r = backtest(rule); if (!r) return Response.json({ error: "The tester is temporarily unavailable." }, { status: 503 });
  const bt = summarise(r);
  const clonedFrom = typeof b.clonedFrom === "string" && /^[a-z0-9_]{1,40}$/.test(b.clonedFrom) ? b.clonedFrom : undefined;
  const s: CStrategy = { id: newId(), uid: u.id, handle: u.handle, title, desc, rule, created: new Date().toISOString(), status: "live", reports: [], followers: [u.id], clonedFrom, private: b.private === true, bt, honesty: honesty(rule, bt) };
  await saveStrategy(s);
  u.postsToday = { d: today, n: pt + 1 }; if (!u.follows.includes(s.id)) u.follows.push(s.id);
  await saveUser(u);
  if (clonedFrom) { const p = await getStrategy(clonedFrom); if (p) { /* parent exists; nothing else to do */ } }
  return Response.json({ ok: true, id: s.id });
}
