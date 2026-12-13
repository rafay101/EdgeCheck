"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function StratActions({ id, followers, cloneHref }: { id: string; followers: number; cloneHref: string }) {
  const [me, setMe] = useState<{ handle: string; follows: string[]; email: string } | null | undefined>();
  const [n, setN] = useState(followers);
  const [on, setOn] = useState(false);
  const [note, setNote] = useState("");
  const [reported, setReported] = useState(false);
  useEffect(() => { fetch("/api/me/").then((r) => r.json()).then((j) => { setMe(j.user); setOn(!!j.user?.follows?.includes(id)); }).catch(() => setMe(null)); }, [id]);
  const login = () => { location.href = `/join/?next=${encodeURIComponent(location.pathname)}`; };
  async function follow() {
    if (!me) return login();
    const r = await fetch(`/api/strategies/${id}/follow/`, { method: "POST" }); const j = await r.json();
    if (r.ok) { setOn(j.following); setN(j.followers); setNote(j.following ? (j.hasEmail ? "We'll email you when it buys or sells." : "Following. Add an email in your profile to get trade alerts.") : ""); }
  }
  async function report() {
    if (!me) return login();
    const reason = prompt("What's wrong with this post? (spam, offensive, misleading…)") ?? "";
    if (!reason) return;
    const r = await fetch(`/api/strategies/${id}/report/`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reason }) });
    if (r.ok) setReported(true);
  }
  return (
    <div className="sactions">
      <button className={on ? "chipbtn on" : "runbtn"} onClick={follow}>{on ? "Following ✓" : "Follow: email me its trades"}</button>
      <Link className="chipbtn" href={cloneHref}>Clone and tweak</Link>
      <button className="chipbtn" onClick={() => { navigator.clipboard.writeText(location.href); setNote("Link copied."); }}>Share</button>
      <span className="small muted">{n} follower{n === 1 ? "" : "s"}</span>
      <span className="spacer" />
      <button className="linkbtn tiny" onClick={report} disabled={reported}>{reported ? "Reported, thanks" : "Report"}</button>
      {note && <div className="small" style={{ flexBasis: "100%" }}>{note}{note.startsWith("Following.") && <> <Link href="/settings/">Add email</Link></>}</div>}
    </div>
  );
}
