"use client";
import { useState } from "react";
import Link from "next/link";

export default function Signup({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [hp, setHp] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      const r = await fetch("/api/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, website: hp, page: location.pathname }) });
      setState(r.ok ? "done" : "error");
    } catch { setState("error"); }
  }
  return (
    <div className={`signup ${compact ? "compact" : ""}`}>
      <div>
        <div className="kicker">The EdgeCheck email</div>
        <h3>One honest strategy test a month</h3>
        <p className="small muted">Each month we backtest a strategy people are hyping online and send you the verdict. No tips, no signals, no spam.</p>
      </div>
      {state === "done" ? (
        <p className="ok-msg"><b>You&apos;re on the list.</b> The next test lands at the start of the month.</p>
      ) : (
        <form onSubmit={submit}>
          <input type="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email address" />
          <input type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="hp" aria-hidden="true" />
          <button type="submit" className="primary" disabled={state === "sending"}>{state === "sending" ? "Adding…" : "Get the email"}</button>
          {state === "error" && <span className="small neg">Something went wrong. Please try again.</span>}
          <span className="tiny muted">Unsubscribe any time. <Link href="/privacy/">Privacy</Link>.</span>
        </form>
      )}
    </div>
  );
}
