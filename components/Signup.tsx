"use client";
import { useState } from "react";
import Link from "next/link";

const M: [string, string][] = [["us", "US stocks"], ["uk", "UK stocks"], ["crypto", "Crypto"], ["gold", "Gold"], ["forex", "Forex"]];

export default function Signup({ compact = false, market }: { compact?: boolean; market?: string }) {
  const [email, setEmail] = useState("");
  const [markets, setMarkets] = useState<string[]>(market ? [market] : []);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [hp, setHp] = useState("");
  const name = M.find((m) => m[0] === market)?.[1];
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      const r = await fetch("/api/subscribe/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, website: hp, page: location.pathname, markets, monthly: true }) });
      setState(r.ok ? "done" : "error");
    } catch { setState("error"); }
  }
  const tog = (k: string) => setMarkets(markets.includes(k) ? markets.filter((x) => x !== k) : [...markets, k]);
  return (
    <div className={`signup ${compact ? "compact" : ""}`}>
      <div>
        <div className="kicker">The EdgeCheck email</div>
        <h3>{name ? `The ${name} weekly` : "One honest strategy test a month"}</h3>
        <p className="small muted">{name ? `A short weekly note on ${name}: how the market moved, the headlines that mattered and which strategies traded. Plus our monthly strategy test.` : "Each month we backtest a strategy people are hyping online and send you the verdict. Add a market below for a weekly note on it too. No tips, no spam."}</p>
      </div>
      {state === "done" ? (
        <p className="ok-msg"><b>You&apos;re on the list.</b> {markets.length ? "Your first weekly note arrives on Monday." : "The next test lands at the start of the month."}</p>
      ) : (
        <form onSubmit={submit}>
          <input type="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email address" />
          <input type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="hp" aria-hidden="true" />
          <button type="submit" className="primary" disabled={state === "sending"}>{state === "sending" ? "Adding…" : "Get the email"}</button>
          <div className="mchips" role="group" aria-label="Weekly market notes">
            <span className="tiny muted">Weekly notes on:</span>
            {M.map(([k, l]) => <label key={k} className={`mchip ${markets.includes(k) ? "on" : ""}`}><input type="checkbox" checked={markets.includes(k)} onChange={() => tog(k)} />{l}</label>)}
          </div>
          {state === "error" && <span className="small neg">Something went wrong. Please try again.</span>}
          <span className="tiny muted">Unsubscribe any time. <Link href="/privacy/">Privacy</Link>.</span>
        </form>
      )}
    </div>
  );
}
