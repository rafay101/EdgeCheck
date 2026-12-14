"use client";
import { useState } from "react";
import Link from "next/link";

export default function AuthForm({ mode }: { mode: "join" | "login" }) {
  const [f, setF] = useState({ handle: "", name: "", email: "", password: "", website: "" });
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch(`/api/auth/${mode}/`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...f, acceptTerms: ok }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { const n = new URLSearchParams(location.search).get("next"); location.href = n && n.startsWith("/") && !n.startsWith("//") ? n : `/u/${j.handle}/`; }
    else { setErr(j.error ?? "Something went wrong."); setBusy(false); }
  }
  return (
    <form className="card authform" onSubmit={go}>
      <label>Username<input required autoComplete="username" value={f.handle} onChange={set("handle")} placeholder="e.g. trend_tom" pattern="[A-Za-z0-9_]{3,20}" /></label>
      {mode === "join" && <label>Display name<input value={f.name} onChange={set("name")} maxLength={40} placeholder="Optional" /></label>}
      {mode === "join" && <label>Email <span className="tiny muted">(optional: only to email you when strategies you follow trade)</span><input type="email" value={f.email} onChange={set("email")} /></label>}
      <label>Password<input required type="password" minLength={mode === "join" ? 8 : 1} autoComplete={mode === "join" ? "new-password" : "current-password"} value={f.password} onChange={set("password")} /></label>
      {mode === "join" && <label className="tick"><input type="checkbox" required checked={ok} onChange={(e) => setOk(e.target.checked)} /> <span>I accept the <Link href="/terms/" target="_blank">terms</Link> and <Link href="/privacy/" target="_blank">privacy policy</Link>.</span></label>}
      <input className="hp" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} aria-hidden="true" />
      <button className="runbtn" disabled={busy}>{busy ? "One moment…" : mode === "join" ? "Create my profile" : "Log in"}</button>
      {err && <p className="small neg">{err}</p>}
      <p className="small muted">{mode === "join" ? <>Already have a profile? <Link href="/login/">Log in</Link>.</> : <>New here? <Link href="/join/">Create a free profile</Link>.</>}</p>
    </form>
  );
}
