"use client";
import { useEffect, useState } from "react";
import { TimeChart, AnnualBars } from "@/components/charts";
import Publish from "@/components/Publish";
import { ASSET_LIST } from "@/lib/markets";

type Op = "<" | ">";
type Cond = { k: "rsi" | "price_ma" | "ma_cross" | "from_high" | "ret" | "nday"; n?: number; v?: number; op?: Op; ma?: "sma" | "ema"; fast?: number; slow?: number; which?: "low" | "high" };
type Rule = { asset: string; mode: "while" | "enter_exit"; entry: Cond[]; exit: Cond[]; hold: number; cost: number };
type St = { cagr: number; sharpe: number; maxdd: number; vol: number };
type Res = { stats: { full: St; bench: St; h1: St; bh1: St; h2: St; bh2: St }; weekly: [string, number, number, number, number][]; crises: [string, string, string, number, number][]; annual: [number, number, number][]; trades: number; exposure: number; band: number[]; start: string; end: string;
  tradeStats: { n: number; winRate: number; avgWin: number; avgLoss: number; best: number; worst: number; avgDays: number; profitFactor: number | null };
  tradeList: { in: string; out: string | null; ret: number; days: number }[] };

const ASSETS: [string, string][] = ASSET_LIST.map((a) => [a.sym, a.name]);
const KINDS: [Cond["k"], string][] = [["price_ma", "Price vs its moving average"], ["ma_cross", "Moving average vs another"], ["rsi", "RSI"], ["from_high", "Distance below its high"], ["ret", "Return over N days"], ["nday", "New N-day low or high"]];
const DEF: Record<Cond["k"], Cond> = {
  price_ma: { k: "price_ma", n: 200, ma: "sma", op: ">" }, ma_cross: { k: "ma_cross", fast: 50, slow: 200, ma: "sma", op: ">" }, rsi: { k: "rsi", n: 14, op: "<", v: 30 },
  from_high: { k: "from_high", n: 252, op: ">", v: 10 }, ret: { k: "ret", n: 126, op: ">", v: 0 }, nday: { k: "nday", n: 10, which: "low" },
};
const PRESETS: [string, Rule][] = [
  ["Golden cross", { asset: "SPY", mode: "while", entry: [{ k: "ma_cross", fast: 50, slow: 200, ma: "sma", op: ">" }], exit: [], hold: 0, cost: 0.1 }],
  ["200-day average", { asset: "SPY", mode: "while", entry: [{ k: "price_ma", n: 200, ma: "sma", op: ">" }], exit: [], hold: 0, cost: 0.1 }],
  ["9/21 EMA", { asset: "SPY", mode: "while", entry: [{ k: "ma_cross", fast: 9, slow: 21, ma: "ema", op: ">" }], exit: [], hold: 0, cost: 0.1 }],
  ["RSI(2) dip", { asset: "SPY", mode: "enter_exit", entry: [{ k: "rsi", n: 2, op: "<", v: 10 }, { k: "price_ma", n: 200, ma: "sma", op: ">" }], exit: [{ k: "price_ma", n: 5, ma: "sma", op: ">" }], hold: 0, cost: 0.1 }],
  ["Buy the 10% dip", { asset: "SPY", mode: "enter_exit", entry: [{ k: "from_high", n: 252, op: ">", v: 10 }], exit: [{ k: "from_high", n: 252, op: "<", v: 0.01 }], hold: 0, cost: 0.1 }],
  ["Nasdaq 6-month momentum", { asset: "QQQ", mode: "while", entry: [{ k: "ret", n: 126, op: ">", v: 0 }], exit: [], hold: 0, cost: 0.1 }],
  ["Bitcoin 50-day trend", { asset: "BTC-USD", mode: "while", entry: [{ k: "price_ma", n: 50, ma: "sma", op: ">" }], exit: [], hold: 0, cost: 0.25 }],
  ["FTSE 100 golden cross", { asset: "ISF.L", mode: "while", entry: [{ k: "ma_cross", fast: 50, slow: 200, ma: "sma", op: ">" }], exit: [], hold: 0, cost: 0.1 }],
];
const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;
const enc = (r: Rule) => btoa(unescape(encodeURIComponent(JSON.stringify(r)))).replace(/=+$/, "");
const dec = (s: string): Rule | null => { try { return JSON.parse(decodeURIComponent(escape(atob(s)))); } catch { return null; } };

function CondRow({ c, set, del }: { c: Cond; set: (c: Cond) => void; del?: () => void }) {
  const N = (key: keyof Cond, w = 64) => <input type="number" value={(c[key] as number) ?? 0} style={{ width: w }} onChange={(e) => set({ ...c, [key]: Number(e.target.value) })} />;
  const OP = (a = "below", b = "above") => <select value={c.op} onChange={(e) => set({ ...c, op: e.target.value as Op })}><option value="<">{a}</option><option value=">">{b}</option></select>;
  const MA = <select value={c.ma} onChange={(e) => set({ ...c, ma: e.target.value as "sma" | "ema" })}><option value="sma">simple</option><option value="ema">exponential</option></select>;
  return (
    <div className="crow">
      <select value={c.k} onChange={(e) => set({ ...DEF[e.target.value as Cond["k"]] })}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      {c.k === "price_ma" && <>Price is {OP()} its {N("n")}-day {MA} average</>}
      {c.k === "ma_cross" && <>The {N("fast")}-day {MA} average is {OP()} the {N("slow")}-day average</>}
      {c.k === "rsi" && <>{N("n", 56)}-day RSI is {OP()} {N("v")}</>}
      {c.k === "from_high" && <>Price is {OP("less", "more")} than {N("v")}% below its {N("n")}-day high</>}
      {c.k === "ret" && <>{N("n")}-day return is {OP()} {N("v")}%</>}
      {c.k === "nday" && <>Price closes at a new {N("n")}-day <select value={c.which} onChange={(e) => set({ ...c, which: e.target.value as "low" | "high" })}><option value="low">low</option><option value="high">high</option></select></>}
      {del && <button type="button" className="x" onClick={del} aria-label="Remove condition">×</button>}
    </div>
  );
}

export default function RuleTester() {
  const [rule, setRule] = useState<Rule>(PRESETS[0][1]);
  const [res, setRes] = useState<Res | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [tries, setTries] = useState(0);
  const [copied, setCopied] = useState(false);
  const [from, setFrom] = useState<string | undefined>();

  async function run(r: Rule = rule) {
    setBusy(true); setErr("");
    try {
      const x = await fetch("/api/backtest/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(r) });
      const j = await x.json();
      if (!x.ok) { setErr(j.error ?? "Something went wrong."); setRes(null); }
      else {
        setRes(j);
        const t = Number(localStorage.getItem("ec_tries") ?? "0") + 1; localStorage.setItem("ec_tries", String(t)); setTries(t);
        history.replaceState(null, "", `?r=${enc(r)}${new URLSearchParams(location.search).get("from") ? `&from=${new URLSearchParams(location.search).get("from")}` : ""}`);
      }
    } catch { setErr("Something went wrong."); }
    setBusy(false);
  }
  useEffect(() => {
    setTries(Number(localStorage.getItem("ec_tries") ?? "0"));
    const q = new URLSearchParams(location.search).get("r");
    const r = q ? dec(q) : null;
    const f = new URLSearchParams(location.search).get("from"); if (f) setFrom(f);
    if (r) { setRule(r); run(r); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const upd = (part: Partial<Rule>) => setRule({ ...rule, ...part });
  const s = res?.stats;
  const kept = s && s.full.sharpe >= s.bench.sharpe + 0.07 && s.full.maxdd >= s.bench.maxdd * (2 / 3) && s.h1.sharpe > 0.4 && s.h2.sharpe > 0.4;
  const beatRet = s && s.h1.cagr > s.bh1.cagr && s.h2.cagr > s.bh2.cagr;
  // expected best Sharpe from pure luck after N tries (18 years of data, Bailey & Lopez de Prado)
  const luck = (n: number) => { if (n < 2) return 0; const z = (p: number) => { const a = [-39.696830, 220.946098, -275.928510, 138.357751, -30.664798, 2.506628], b = [-54.476098, 161.585836, -155.698979, 66.801311, -13.280681], q = p - 0.5, r = q * q; return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }; const g = 0.5772; return (1 / Math.sqrt(18.5)) * ((1 - g) * z(1 - 1 / n) + g * z(1 - 1 / (n * Math.E))); };
  const assetName = ASSETS.find((a) => a[0] === rule.asset)?.[1] ?? rule.asset;

  return (
    <>
      <div className="card tester">
        <div className="presets"><span className="small muted">Start from:</span>{PRESETS.map(([n, r]) => <button key={n} type="button" className="chipbtn" onClick={() => { setRule(r); run(r); }}>{n}</button>)}</div>
        <div className="trow"><label>Market</label><select value={rule.asset} onChange={(e) => upd({ asset: e.target.value })}>{ASSETS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div className="trow"><label>Type of rule</label>
          <div className="seg"><button type="button" className={rule.mode === "while" ? "on" : ""} onClick={() => upd({ mode: "while" })}>Hold while true</button><button type="button" className={rule.mode === "enter_exit" ? "on" : ""} onClick={() => upd({ mode: "enter_exit", exit: rule.exit.length ? rule.exit : [{ k: "price_ma", n: 5, ma: "sma", op: ">" }] })}>Buy signal, then sell signal</button></div>
        </div>
        <div className="trow top"><label>{rule.mode === "while" ? "Hold when all of these are true" : "Buy when all of these are true"}</label>
          <div className="conds">
            {rule.entry.map((c, i) => <CondRow key={i} c={c} set={(n) => upd({ entry: rule.entry.map((q, j) => (j === i ? n : q)) })} del={rule.entry.length > 1 ? () => upd({ entry: rule.entry.filter((_, j) => j !== i) }) : undefined} />)}
            {rule.entry.length < 3 && <button type="button" className="add" onClick={() => upd({ entry: [...rule.entry, DEF.price_ma] })}>+ Add a condition</button>}
          </div>
        </div>
        {rule.mode === "enter_exit" && (
          <div className="trow top"><label>Sell when any of these happen</label>
            <div className="conds">
              {rule.exit.map((c, i) => <CondRow key={i} c={c} set={(n) => upd({ exit: rule.exit.map((q, j) => (j === i ? n : q)) })} del={() => upd({ exit: rule.exit.filter((_, j) => j !== i) })} />)}
              {rule.exit.length < 3 && <button type="button" className="add" onClick={() => upd({ exit: [...rule.exit, DEF.rsi] })}>+ Add a sell condition</button>}
              <div className="crow">or after <input type="number" value={rule.hold} style={{ width: 64 }} onChange={(e) => upd({ hold: Number(e.target.value) })} /> trading days (0 = no limit)</div>
            </div>
          </div>
        )}
        <div className="trow"><label>Cost per trade</label><div><input type="number" step="0.05" value={rule.cost} style={{ width: 70 }} onChange={(e) => upd({ cost: Number(e.target.value) })} />% <span className="tiny muted">UK investors usually pay 0.1% to 0.5% including FX and spreads.</span></div></div>
        <div className="trow"><label></label><div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <button type="button" className="runbtn" onClick={() => run()} disabled={busy}>{busy ? "Testing…" : "Test this rule"}</button>
          {res && <button type="button" className="chipbtn" onClick={() => { navigator.clipboard.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Link copied" : "Copy link to this test"}</button>}
          {err && <span className="neg small">{err}</span>}
        </div></div>
      </div>

      {res && s && (
        <section className="results">
          <div className={`callout ${kept ? "" : "amber"}`} style={{ marginTop: 28 }}>
            <b>{kept ? "This rule would pass our keep test." : beatRet ? "It beat holding on return in both halves, but failed our risk checks." : "This rule would not make our list."}</b>{" "}
            {pct(s.full.cagr)} a year against {pct(s.bench.cagr)} for simply holding {assetName}, with a worst fall of {pct(s.full.maxdd, 0)} against {pct(s.bench.maxdd, 0)}. Sharpe ratio {s.full.sharpe.toFixed(2)} against {s.bench.sharpe.toFixed(2)}.
            {tries > 1 && <> You have now tested {tries} rules. After that many tries, luck alone would typically produce a Sharpe ratio about <b>{luck(tries).toFixed(2)}</b> higher than a rule&apos;s true value, so treat the best of them with suspicion.</>}
          </div>
          <div className="grid4" style={{ marginTop: 18 }}>
            <div className="tile"><div className="k">Return per year</div><div className="v">{pct(s.full.cagr)}</div><div className="s">Holding: {pct(s.bench.cagr)}</div></div>
            <div className="tile"><div className="k">Worst fall</div><div className="v">{pct(s.full.maxdd, 0)}</div><div className="s">Holding: {pct(s.bench.maxdd, 0)}</div></div>
            <div className="tile"><div className="k">Sharpe ratio</div><div className="v">{s.full.sharpe.toFixed(2)}</div><div className="s">Holding: {s.bench.sharpe.toFixed(2)}</div></div>
            <div className="tile"><div className="k">Trades</div><div className="v">{res.trades}</div><div className="s">Invested {pct(res.exposure, 0)} of the time</div></div>
          </div>
          <div className="card" style={{ marginTop: 18 }}>
            <div className="legend"><span><i className="ln" style={{ borderColor: "var(--c1)" }} />Your rule</span><span><i className="ln dash" style={{ borderColor: "var(--c2)" }} />Holding {rule.asset}</span><span><i className="sw" style={{ background: "var(--c1)", opacity: .25 }} />Invested</span></div>
            <TimeChart title="Growth of 1" dates={res.weekly.map((w) => w[0])} fmt="money" log height={320} band={res.band} bandLabel="Invested"
              series={[{ label: `Holding ${rule.asset}`, color: "var(--c2)", values: res.weekly.map((w) => w[2]), dash: true }, { label: "Your rule", color: "var(--c1)", values: res.weekly.map((w) => w[1]), width: 2.4 }]} />
            <h3>Drawdowns</h3>
            <TimeChart title="Drawdown" dates={res.weekly.map((w) => w[0])} fmt="pct0" height={180} zero endLabels={false}
              series={[{ label: `Holding ${rule.asset}`, color: "var(--c2)", values: res.weekly.map((w) => w[4]), width: 1.5 }, { label: "Your rule", color: "var(--c1)", values: res.weekly.map((w) => w[3]), area: true }]} />
          </div>
          <div className="grid2" style={{ marginTop: 18 }}>
            <div className="card tcard"><table>
              <thead><tr><th></th><th className="n">{res.start.slice(0, 4)}–17</th><th className="n">Holding</th><th className="n">2017–26</th><th className="n">Holding</th></tr></thead>
              <tbody>
                <tr><td>Return / yr</td><td className="n"><b>{pct(s.h1.cagr)}</b></td><td className="n">{pct(s.bh1.cagr)}</td><td className="n"><b>{pct(s.h2.cagr)}</b></td><td className="n">{pct(s.bh2.cagr)}</td></tr>
                <tr><td>Sharpe</td><td className="n"><b>{s.h1.sharpe.toFixed(2)}</b></td><td className="n">{s.bh1.sharpe.toFixed(2)}</td><td className="n"><b>{s.h2.sharpe.toFixed(2)}</b></td><td className="n">{s.bh2.sharpe.toFixed(2)}</td></tr>
                <tr><td>Worst fall</td><td className="n"><b>{pct(s.h1.maxdd, 0)}</b></td><td className="n">{pct(s.bh1.maxdd, 0)}</td><td className="n"><b>{pct(s.h2.maxdd, 0)}</b></td><td className="n">{pct(s.bh2.maxdd, 0)}</td></tr>
              </tbody></table></div>
            <div className="card tcard"><table>
              <thead><tr><th>Crash</th><th className="n">Your rule</th><th className="n">Holding</th></tr></thead>
              <tbody>{res.crises.map(([n, , , a, b]) => <tr key={n}><td>{n}</td><td className={`n ${a < 0 ? "neg" : "pos"}`}>{pct(a)}</td><td className="n muted">{pct(b)}</td></tr>)}</tbody></table></div>
          </div>
          <div className="card" style={{ marginTop: 18 }}>
            <h3 style={{ marginTop: 0 }}>Trades</h3>
            <div className="grid4" style={{ marginBottom: 14 }}>
              <div className="tile"><div className="k">Winning trades</div><div className="v">{pct(res.tradeStats.winRate, 0)}</div><div className="s">of {res.tradeStats.n} closed trades</div></div>
              <div className="tile"><div className="k">Average win / loss</div><div className="v" style={{ fontSize: 22 }}><span className="pos">{pct(res.tradeStats.avgWin)}</span> / <span className="neg">{pct(res.tradeStats.avgLoss)}</span></div><div className="s">Profit factor {res.tradeStats.profitFactor == null ? "–" : res.tradeStats.profitFactor.toFixed(2)}</div></div>
              <div className="tile"><div className="k">Best / worst trade</div><div className="v" style={{ fontSize: 22 }}><span className="pos">{pct(res.tradeStats.best)}</span> / <span className="neg">{pct(res.tradeStats.worst)}</span></div></div>
              <div className="tile"><div className="k">Average holding time</div><div className="v">{Math.round(res.tradeStats.avgDays)}</div><div className="s">trading days</div></div>
            </div>
            {res.tradeList.length > 0 && <details><summary className="small">Show the last {res.tradeList.length} trades</summary><div className="scroll"><table><thead><tr><th>Bought</th><th>Sold</th><th className="n">Days</th><th className="n">Return</th></tr></thead>
              <tbody>{res.tradeList.map((t) => <tr key={t.in}><td>{t.in}</td><td>{t.out ?? <span className="badge ok">Still open</span>}</td><td className="n">{t.days}</td><td className={`n ${t.ret >= 0 ? "pos" : "neg"}`}>{pct(t.ret)}</td></tr>)}</tbody></table></div></details>}
          </div>
          <div className="card" style={{ marginTop: 18 }}><AnnualBars rows={res.annual} aLabel="Your rule" bLabel={`Holding ${rule.asset}`} /></div>
          <Publish rule={rule} clonedFrom={from} kept={!!kept} />
          <p className="small" style={{ marginTop: 12 }}>Want to trade it by hand on live prices? <a href={`/trade/?s=${encodeURIComponent(rule.asset)}`}>Open {rule.asset} in paper trading</a>.</p>
          <p className="tiny muted" style={{ marginTop: 12 }}>{res.start} to {res.end}. Signals act at the close; money not invested earns short-term Treasuries. Prices include dividends where the fund pays them; Bitcoin and currencies are priced in dollars, the FTSE fund in pence. Past results don&apos;t predict future ones and this is not advice.</p>
        </section>
      )}
    </>
  );
}
