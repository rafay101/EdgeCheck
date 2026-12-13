"use client";
import { useState } from "react";
export function AdminLogin() {
  const [k, setK] = useState(""); const [e, setE] = useState("");
  return (<form className="card authform" onSubmit={async (ev) => { ev.preventDefault(); const r = await fetch("/api/admin/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: k }) }); if (r.ok) location.reload(); else setE("Wrong key."); }}>
    <label>Admin key<input type="password" value={k} onChange={(x) => setK(x.target.value)} /></label><button className="runbtn">Unlock</button>{e && <p className="neg small">{e}</p>}</form>);
}
export function AdminActions({ id, status }: { id: string; status: string }) {
  const [st, setSt] = useState(status);
  const act = async (action: string) => { const r = await fetch("/api/admin/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, action }) }); const j = await r.json(); if (r.ok) setSt(j.status); };
  return (<span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><span className="badge neutral">{st}</span>
    {st !== "live" && <button className="chipbtn" onClick={() => act("restore")}>Restore</button>}
    {st === "live" && <button className="chipbtn" onClick={() => act("hide")}>Hide</button>}
    {st !== "removed" && <button className="chipbtn" onClick={() => act("remove")}>Remove</button>}
    <button className="chipbtn" onClick={() => act("ban")}>Ban author</button></span>);
}
