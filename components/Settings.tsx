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
  const [pw, setPw] = useState(""); const [del, setDel] = useState(""); const [sure, setSure] = useState(false);
  async function remove(e: React.FormEvent) {
    e.preventDefault(); setDel("");
    const r = await fetch("/api/me/delete/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: pw }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) location.href = "/?deleted=1"; else setDel(j.error ?? "Something went wrong.");
  }
  return (<>
    <form className="card authform" onSubmit={save}>
      <label>Display name<input value={f.name} maxLength={40} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label>About you<textarea rows={3} maxLength={280} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></label>
      <label>Email for trade alerts<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}><button className="runbtn">Save</button>{msg && <span className="small">{msg}</span>}
        <a href={`/u/${handle}/`} className="small">View my profile</a><button type="button" className="chipbtn" onClick={out}>Log out</button></div>
    </form>

    <div className="card authform" style={{ marginTop: 20 }}>
      <h3 style={{ margin: 0 }}>Your data</h3>
      <p className="small muted" style={{ margin: 0 }}>Download a copy of your profile, strategies, paper-trading account and email preferences as a JSON file.</p>
      <div><a className="chipbtn" href="/api/me/export/" download>Download my data</a></div>
    </div>

    <form className="card authform danger" style={{ marginTop: 20 }} onSubmit={remove}>
      <h3 style={{ margin: 0 }}>Delete my account</h3>
      <p className="small muted" style={{ margin: 0 }}>This removes your profile, your strategies, your paper account, your follows and your email sign-up straight away. It can&apos;t be undone.</p>
      <label>Type your password to confirm<input type="password" autoComplete="current-password" required value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      <label className="tick"><input type="checkbox" required checked={sure} onChange={(e) => setSure(e.target.checked)} /> <span>I understand this deletes everything.</span></label>
      <div><button className="dangerbtn" disabled={!sure || !pw}>Delete my account</button>{del && <span className="small neg" style={{ marginLeft: 10 }}>{del}</span>}</div>
    </form>
  </>);
}
