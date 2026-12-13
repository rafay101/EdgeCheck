import { userByHandle, checkPassword, startSession } from "@/lib/auth";

export async function POST(req: Request) {
  let b: Record<string, string>;
  try { b = await req.json(); } catch { return Response.json({ error: "Bad request." }, { status: 400 }); }
  const u = await userByHandle(String(b.handle ?? "").trim().toLowerCase());
  if (!u || u.banned || !checkPassword(u, String(b.password ?? ""))) return Response.json({ error: "Wrong username or password." }, { status: 401 });
  await startSession(u.id);
  return Response.json({ ok: true, handle: u.handle });
}
