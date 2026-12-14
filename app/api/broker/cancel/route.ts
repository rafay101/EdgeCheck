import { currentUser } from "@/lib/auth";
import { getAccount, saveAccount } from "@/lib/broker";
export async function POST(req: Request) {
  const u = await currentUser(); if (!u) return Response.json({ error: "login" }, { status: 401 });
  const { id } = await req.json().catch(() => ({}));
  const a = await getAccount(u.id); const o = a.orders.find((x) => x.id === id && x.status === "open");
  if (!o) return Response.json({ error: "Order not found." }, { status: 404 });
  o.status = "cancelled"; await saveAccount(a); return Response.json({ ok: true });
}
