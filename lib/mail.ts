/** Sends email through Resend when RESEND_API_KEY and MAIL_FROM are set in Vercel. Otherwise does nothing. */
import { createHmac } from "node:crypto";
import { SITE } from "@/lib/data";

export const mailReady = () => !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
const secret = () => process.env.SESSION_SECRET || "ec-" + (process.env.BLOB_READ_WRITE_TOKEN ?? "dev");
export const unsubToken = (id: string) => createHmac("sha256", secret()).update("unsub:" + id).digest("base64url").slice(0, 22);
export const unsubLink = (id: string) => `${SITE}/api/unsubscribe/?id=${id}&t=${unsubToken(id)}`;

export async function sendMail(to: string, subject: string, html: string, unsub?: string) {
  if (!mailReady()) return false;
  const foot = `<p style="color:#777;font-size:12px;margin-top:28px">EdgeCheck tests strategies on past data. Nothing here is financial advice.${unsub ? ` <a href="${unsub}">Unsubscribe</a>.` : ""}</p>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject, html: `<div style="font-family:system-ui,sans-serif;max-width:560px;line-height:1.5">${html}${foot}</div>`, headers: unsub ? { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : undefined }),
  });
  return r.ok;
}
