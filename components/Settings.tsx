"use client";
import { useState } from "react";
export default function Settings({ name, bio, email, handle }: { name: string; bio: string; email: string; handle: string }) {
  const [f, setF] = useState({ name, bio, email });
  const [msg, setMsg] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    const r = await fetch("/api/me/", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
    const j = await r.json().catch(() => ({})); setMsg(r.ok ? "Saved." : j.error ?? "Something went wrong.");
  }
  async function out() { await fetch("/api/auth/logout/", { method: "POST" }); location.href = "/"; }
  return (
    <form className="card authform" onSubmit={save}>
      <label>Display name<input value={f.name} maxLength={40} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label>About you<textarea rows={3} maxLength={280} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></label>
      <label>Email for trade alerts<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}><button className="runbtn">Save</button>{msg && <span className="small">{msg}</span>}
        <a href={`/u/${handle}/`} className="small">View my profile</a><button type="button" className="chipbtn" onClick={out}>Log out</button></div>
    </form>
  );
}
