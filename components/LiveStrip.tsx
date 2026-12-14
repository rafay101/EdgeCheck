"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { assetInfo } from "@/lib/markets";

type Q = { sym: string; px: number; prev: number };
const SYMS = ["SPY", "QQQ", "ISF.L", "BTC-USD", "GC=F", "SI=F", "GBPUSD=X", "EURUSD=X"];
const fmt = (s: string, v: number) => v.toLocaleString("en-GB", { minimumFractionDigits: s.endsWith("=X") ? 4 : 2, maximumFractionDigits: s.endsWith("=X") ? 4 : 2 });

export default function LiveStrip() {
  const [q, setQ] = useState<Record<string, Q>>({});
  useEffect(() => {
    let on = true;
    const load = () => fetch(`/api/quotes/?s=${encodeURIComponent(SYMS.join(","))}`).then((r) => r.json()).then((d) => on && setQ(d)).catch(() => {});
    load(); const t = setInterval(load, 30000);
    return () => { on = false; clearInterval(t); };
  }, []);
  return (
    <div className="livestrip" aria-label="Live prices">
      {SYMS.map((s) => {
        const x = q[s]; const ch = x ? x.px / x.prev - 1 : 0; const a = assetInfo(s)!;
        return (
          <Link key={s} href={`/trade/?s=${encodeURIComponent(s)}`} className="ltile">
            <span className="lt-n">{a.name}</span>
            <span className="lt-v">{x ? fmt(s, x.px) : "…"}</span>
            <span className={"lt-c " + (ch >= 0 ? "up" : "down")}>{x ? `${ch >= 0 ? "+" : ""}${(ch * 100).toFixed(2)}%` : " "}</span>
          </Link>
        );
      })}
    </div>
  );
}
