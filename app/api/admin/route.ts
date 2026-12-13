import { isAdmin, grantAdmin, getUser, saveUser } from "@/lib/auth";
import { getStrategy, saveStrategy, allStrategies } from "@/lib/community";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  if (b.key) return (await grantAdmin(String(b.key))) ? Response.json({ ok: true }) : Response.json({ error: "Wrong key." }, { status: 401 });
  if (!(await isAdmin())) return Response.json({ error: "Not allowed." }, { status: 403 });
  const s = await getStrategy(String(b.id ?? "")); if (!s) return Response.json({ error: "Not found." }, { status: 404 });
  if (b.action === "hide") s.status = "hidden";
  else if (b.action === "restore") { s.status = "live"; s.reports = []; }
  else if (b.action === "remove") s.status = "removed";
  else if (b.action === "ban") { const u = await getUser(s.uid); if (u) { u.banned = true; await saveUser(u); }
    for (const o of await allStrategies(true)) if (o.uid === s.uid && o.id !== s.id) { o.status = "removed"; await saveStrategy(o); }
    s.status = "removed"; }
  await saveStrategy(s);
  return Response.json({ ok: true, status: s.status });
}
