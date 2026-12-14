import { currentUser } from "@/lib/auth";
import { getAccount, saveAccount, START_CASH } from "@/lib/broker";
export async function POST() {
  const u = await currentUser(); if (!u) return Response.json({ error: "login" }, { status: 401 });
  const a = await getAccount(u.id);
  await saveAccount({ uid: u.id, created: new Date().toISOString(), start: START_CASH, cash: START_CASH, positions: {}, orders: [], equity: [], resets: a.resets + 1 });
  return Response.json({ ok: true });
}
