import { remove } from "@/lib/store";
import { unsubToken } from "@/lib/mail";
import { getUser, saveUser } from "@/lib/auth";

export async function GET(req: Request) {
  const u = new URL(req.url); const id = u.searchParams.get("id") ?? "", t = u.searchParams.get("t") ?? "";
  if (!/^[a-z0-9:]{8,40}$/.test(id) || t !== unsubToken(id)) return new Response("This unsubscribe link is not valid.", { status: 400 });
  if (id.startsWith("u:")) { const usr = await getUser(id.slice(2)); if (usr) { usr.email = undefined; await saveUser(usr); } }
  else await remove(`signups/${id}.json`);
  return new Response("<p style='font-family:system-ui'>You have been unsubscribed. <a href='/'>Back to EdgeCheck</a></p>", { headers: { "content-type": "text/html" } });
}

/** One-click unsubscribe from mail apps (RFC 8058). */
export const POST = GET;
