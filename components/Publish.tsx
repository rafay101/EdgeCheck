"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Me = { handle: string } | null;
export default function Publish({ rule, clonedFrom, kept }: { rule: unknown; clonedFrom?: string; kept: boolean }) {
  const [me, setMe] = useState<Me | undefined>();
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "error">("idle");
  const [err, setErr] = useState("");
  const [priv, setPriv] = useState(true);
  useEffect(() => { fetch("/api/me/").then((r) => r.json()).then((j) => setMe(j.user)).catch(() => setMe(null)); }, []);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setState("sending"); setErr("");
    const r = await fetch("/api/strategies/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title, desc, rule, clonedFrom, private: priv }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) location.href = `/c/${j.id}/`; else { setErr(j.error ?? "Something went wrong."); setState("error"); }
  }
  const next = typeof window !== "undefined" ? encodeURIComponent(location.pathname + location.search) : "";
  return (
    <div className="card publish" style={{ marginTop: 18 }}>
      <div className="kicker">Put it to the live test</div>
      <h3 style={{ marginTop: 4 }}>Save this strategy and we&apos;ll paper-trade it from today</h3>
      <p className="small muted">Backtests are easy to cherry-pick. Once published, your rule trades on paper every day from now on, and the leaderboard ranks strategies only on what they do after they were posted. {kept ? "This one passes our keep test, so it starts with a strong honesty score." : ""}</p>
      {me === undefined ? null : me === null ? (
        <p><Link className="runbtn" href={`/join/?next=${next}`}>Create a free profile to publish</Link> <span className="small muted">or <Link href={`/login/?next=${next}`}>log in</Link></span></p>
      ) : (
        <form onSubmit={go} className="pubform">
          <input required minLength={4} maxLength={70} placeholder="Name it, e.g. Bitcoin trend with a 50-day filter" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea maxLength={600} rows={3} placeholder="Why should it work? (optional; no links or contact details)" value={desc} onChange={(e) => setDesc(e.target.value)} />
          <label className="small" style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={priv} onChange={(e) => setPriv(e.target.checked)} /> Keep it private: only you see it, and it stays off the public leaderboard</label>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <button className="runbtn" disabled={state === "sending"}>{state === "sending" ? "Saving…" : priv ? "Save and paper-trade it" : `Publish as @${me.handle}`}</button>
            {err && <span className="small neg">{err}</span>}
            <span className="tiny muted">By publishing you agree to our <Link href="/community/rules/">community rules</Link>.</span>
          </div>
        </form>
      )}
    </div>
  );
}
