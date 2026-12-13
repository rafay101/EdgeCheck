import { currentUser, saveUser } from "@/lib/auth";
import { getStrategy, saveStrategy } from "@/lib/community";

export async function POST(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const u = await currentUser(); if (!u) return Response.json({ error: "Please log in to follow." }, { status: 401 });
  const s = await getStrategy(id); if (!s || s.status !== "live" || (s.private && s.uid !== u.id)) return Response.json({ error: "Not found." }, { status: 404 });
  const on = !u.follows.includes(id);
  u.follows = on ? [...u.follows, id] : u.follows.filter((x) => x !== id);
  s.followers = on ? Array.from(new Set([...s.followers, u.id])) : s.followers.filter((x) => x !== u.id);
  await Promise.all([saveUser(u), saveStrategy(s)]);
  return Response.json({ ok: true, following: on, followers: s.followers.length, hasEmail: !!u.email });
}
