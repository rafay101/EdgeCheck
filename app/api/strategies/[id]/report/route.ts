import { currentUser } from "@/lib/auth";
import { getStrategy, saveStrategy, REPORT_HIDE } from "@/lib/community";
import { writeJSON } from "@/lib/store";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const u = await currentUser(); if (!u) return Response.json({ error: "Please log in to report." }, { status: 401 });
  const s = await getStrategy(id); if (!s) return Response.json({ error: "Not found." }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  if (!s.reports.includes(u.id)) s.reports.push(u.id);
  if (s.reports.length >= REPORT_HIDE && s.status === "live") s.status = "hidden";
  await saveStrategy(s);
  await writeJSON(`reports/${id}-${u.id}.json`, { id, by: u.handle, reason: String(b.reason ?? "").slice(0, 300), at: new Date().toISOString() });
  return Response.json({ ok: true });
}
